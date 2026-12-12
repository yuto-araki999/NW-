// ===== MariaDB（mysql クライアントと簡易 SQL エンジン） =====
function initMysql(m) {
  m.mysql = {
    users: [
      { user: "root", host: "localhost", pw: null, sock: true },
      { user: "mariadb.sys", host: "localhost", pw: null, locked: true },
      { user: "mysql", host: "localhost", pw: null, sock: true },
      { user: "", host: "localhost", pw: null },
      { user: "", host: m.hostname, pw: null },
    ],
    grants: [
      { user: "root", host: "localhost", db: "*", privs: ["ALL PRIVILEGES"], opt: true },
      { user: "mysql", host: "localhost", db: "*", privs: ["ALL PRIVILEGES"], opt: true },
      { user: "", host: "localhost", db: "test", privs: ["ALL PRIVILEGES"] },
      { user: "", host: m.hostname, db: "test", privs: ["ALL PRIVILEGES"] },
    ],
    dbs: { mysql: { sys: true, tables: {} }, test: { tables: {} } },
    secured: false,
  };
}
const hostMatch = (pat, h) => new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$", "i").test(h);
function findAcct(my, user, host, ip) {
  const cands = my.users.filter((u) => u.user === user && (hostMatch(u.host, host) || (ip && hostMatch(u.host, ip)))).sort((p, q) => (q.host.includes("%") ? 0 : 1) - (p.host.includes("%") ? 0 : 1));
  if (cands.length) return cands[0];
  const anon = my.users.find((u) => u.user === "" && (hostMatch(u.host, host) || (ip && hostMatch(u.host, ip))));
  return anon || null;
}
function canDb(sess, db) {
  const g = sess.my.grants.filter((x) => x.user === sess.acct.user && x.host === sess.acct.host);
  return g.some((x) => x.db === "*" || x.db === db);
}
function isSuper(sess) { return sess.my.grants.some((x) => x.user === sess.acct.user && x.host === sess.acct.host && x.db === "*"); }

// mysql コマンド
function mysqlCmd(x, a) {
  const m = x.m;
  if (!m.pkgs.includes("mariadb105")) return E("-bash: mysql: コマンドが見つかりません（クライアントは sudo dnf install -y mariadb105）", 127);
  let user = x.user, pw = undefined, host = null, exec = null, db = null, askPw = false;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (v === "-u") user = a[++i]; else if (v.startsWith("-u") && v.length > 2) user = v.slice(2);
    else if (v === "-p") askPw = true; else if (v.startsWith("-p")) pw = v.slice(2); else if (v.startsWith("--password=")) pw = v.slice(11);
    else if (v === "-h") host = a[++i]; else if (v.startsWith("-h")) host = v.slice(2);
    else if (v === "-e") exec = a[++i]; else if (v === "-P") i++;
    else if (v.startsWith("--user=")) user = v.slice(7); else if (v.startsWith("--host=")) host = v.slice(7);
    else if (!v.startsWith("-")) db = v;
  }
  const go = (pass) => mysqlConnect(x, { user, pw: pass, host, exec, db, usedPw: pass !== undefined && pass !== "" });
  if (askPw) return { o: "", c: 0, prompt: { text: "Enter password:", secret: true, fn: (p) => go(p) } };
  return go(pw);
}
function mysqlConnect(x, o) {
  const m = x.m; let srv, srcHost = "localhost", srcIp = null;
  const local = !o.host || o.host === "localhost";
  if (local) {
    if (!SVCactive(m, "mariadb")) return E("ERROR 2002 (HY000): Can't connect to local server through socket '/var/lib/mysql/mysql.sock' (2)\n（ローカルで MariaDB が動いていません。systemctl status mariadb）");
    srv = m;
  } else {
    const c = tcpConnect(m, o.host, 3306);
    if (!c.ok) { const code = c.fw ? 113 : c.timeout ? 110 : 111; return E(`ERROR 2002 (HY000): Can't connect to server on '${o.host}' (${code})\n（${c.e}）`); }
    if (c.svc !== "mariadb" && c.svc !== "mysql") return E(`ERROR 2002 (HY000): Can't connect to server on '${o.host}' (111)`);
    srv = c.dst; srcIp = c.sip; srcHost = c.sip === "127.0.0.1" ? "localhost" : c.sip;
  }
  const my = srv.mysql;
  const viaIp = !local ? srcIp : null;
  const acct = findAcct(my, o.user, local ? "localhost" : srcHost, viaIp);
  const hostShown = local ? "localhost" : srcIp;
  if (!acct) return E(local ? `ERROR 1045 (28000): Access denied for user '${o.user}'@'localhost' (using password: ${o.usedPw ? "YES" : "NO"})` : `ERROR 1130 (HY000): Host '${srcIp}' is not allowed to connect to this MariaDB server\n${o.user === "root" ? "（root はリモートから接続できない設定です。これが安全な状態で、アプリ用のユーザーで接続します）" : `（'${o.user}'@'${srcIp}' に当てはまるユーザーがいません。'ユーザー'@'接続元' の組を確認します）`}`);
  if (acct.locked) return E(`ERROR 4151 (HY000): Access denied, this account is locked`);
  let ok = false;
  if (acct.sock && local && x.user === acct.user && !o.usedPw) ok = true;
  else if (acct.pw === null) ok = !o.usedPw || acct.user === "";
  else ok = o.pw === acct.pw;
  if (acct.sock && local && x.user === acct.user) ok = true;
  if (!ok) return E(`ERROR 1045 (28000): Access denied for user '${o.user}'@'${hostShown}' (using password: ${o.usedPw ? "YES" : "NO"})`);
  const sess = { srv, my, acct, user: o.user || "", db: null, tx: null, buf: "", srcHost: hostShown, remote: !local, from: m };
  if (o.db) { if (!my.dbs[o.db]) return E(`ERROR 1049 (42000): Unknown database '${o.db}'`); if (!canDb(sess, o.db)) return E(`ERROR 1044 (42000): Access denied for user '${acct.user}'@'${acct.host}' to database '${o.db}'`); sess.db = o.db; }
  if (sess.remote) { m.track.dbRemote = (m.track.dbRemote || []).concat([{ user: acct.user, host: acct.host, db: sess.db, at: srv.id }]); srv.track.dbRemoteIn = true; srv.track.dbRemoteAt = Date.now(); }
  if (acct.user === "" ) srv.track.anonLogin = true;
  if (o.exec != null) { const r = sqlRun(sess, o.exec, true); if (sess.remote && !r.e) m.track.dbRemoteExec = (m.track.dbRemoteExec || 0) + 1; return r; }
  return { o: `Welcome to the MariaDB monitor.  Commands end with ; or \\g.\nYour MariaDB connection id is ${8 + Math.floor(rnd() * 40)}\nServer version: ${srv.dbVer || "10.5.29-MariaDB MariaDB Server"}\n\nCopyright (c) 2000, 2018, Oracle, MariaDB Corporation Ab and others.\n\nType 'help;' or '\\h' for help. Type '\\c' to clear the current input statement.\n\n`, c: 0, sql: sess };
}
CMD.mysql = mysqlCmd; CMD.mariadb = mysqlCmd;
const sqlPrompt = (sess) => (sess.buf ? "    -> " : `MariaDB [${sess.db || "(none)"}]> `);

// 対話モード：1行受け取って処理
function sqlLine(sess, line) {
  const t = line.trim();
  if (!sess.buf && /^(exit|quit|\\q)\s*;?$/i.test(t)) return { o: "Bye\n", exit: true };
  if (/\\c\s*$/.test(t)) { sess.buf = ""; return { o: "" }; }
  sess.buf += (sess.buf ? "\n" : "") + line;
  if (!/;\s*$|\\G\s*$|\\g\s*$/.test(sess.buf.trim()) && !/^(help|\\h|use\s+\w+)\s*$/i.test(sess.buf.trim())) return { o: "" };
  const q = sess.buf; sess.buf = "";
  return sqlRun(sess, q, false);
}
function sqlSplit(s) { const out = []; let cur = "", q = null; for (const ch of s) { if (q) { cur += ch; if (ch === q) q = null; continue; } if (ch === "'" || ch === '"' || ch === "`") { q = ch; cur += ch; continue; } if (ch === ";") { if (cur.trim()) out.push(cur.trim()); cur = ""; continue; } cur += ch; } if (cur.trim()) out.push(cur.trim().replace(/\\[gG]$/, "")); return out; }
function sqlRun(sess, text, batch) {
  let o = "", e = "";
  for (const st of sqlSplit(text)) {
    const t0 = Date.now();
    let r;
    try { r = sqlStmt(sess, st); } catch (err) { r = { e: `ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MariaDB server version for the right syntax to use near '${st.slice(0, 30)}' at line 1` }; }
    if (r.e) { e += r.e + "\n"; if (batch) break; continue; }
    if (r.rows) { if (!r.rows.length) o += batch ? "" : "Empty set (0.000 sec)\n\n"; else o += (batch ? tsv(r.cols, r.rows) : grid(r.cols, r.rows) + `${r.rows.length} row${r.rows.length > 1 ? "s" : ""} in set (0.00${Math.floor(rnd() * 9)} sec)\n\n`); }
    else if (!batch) o += (r.msg || `Query OK, ${r.n || 0} row${r.n === 1 ? "" : "s"} affected (0.00${Math.floor(rnd() * 9)} sec)`) + "\n" + (r.extra || "") + "\n";
  }
  return { o, e, c: e ? 1 : 0 };
}
function grid(cols, rows) {
  const w = cols.map((c, i) => Math.max(String(c).length, ...rows.map((r) => String(r[i] ?? "NULL").length)));
  const line = "+" + w.map((n) => "-".repeat(n + 2)).join("+") + "+\n";
  const row = (r) => "| " + r.map((v, i) => String(v ?? "NULL").padEnd(w[i])).join(" | ") + " |\n";
  return line + row(cols) + line + rows.map(row).join("") + line;
}
const tsv = (cols, rows) => cols.join("\t") + "\n" + rows.map((r) => r.map((v) => v ?? "NULL").join("\t")).join("\n") + "\n";
const unq = (s) => (s || "").trim().replace(/^[`'"]|[`'"]$/g, "");
function parseAcct(s) { const mm = s.trim().match(/^['"`]?([^'"`@]*)['"`]?(?:@['"`]?([^'"`]*)['"`]?)?$/); return mm ? { user: mm[1], host: mm[2] === undefined ? "%" : mm[2] } : null; }
function sqlVal(v) { v = v.trim(); if (/^null$/i.test(v)) return null; if (/^'.*'$|^".*"$/.test(v)) return v.slice(1, -1).replace(/''/g, "'"); if (/^-?\d+(\.\d+)?$/.test(v)) return +v; if (/^now\(\)$/i.test(v)) return new Date().toISOString().slice(0, 19).replace("T", " "); return v; }
function splitTop(s, sep = ",") { const out = []; let d = 0, cur = "", q = null; for (const ch of s) { if (q) { cur += ch; if (ch === q) q = null; continue; } if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; } if (ch === "(") d++; if (ch === ")") d--; if (ch === sep && d === 0) { out.push(cur); cur = ""; continue; } cur += ch; } if (cur.trim()) out.push(cur); return out; }
function whereFn(w, cols) {
  if (!w) return () => true;
  const parts = w.split(/\s+and\s+/i).map((c) => { const mm = c.trim().match(/^`?(\w+)`?\s*(=|!=|<>|>=|<=|>|<|like)\s*(.+)$/i); if (!mm) throw new Error("where"); return { i: cols.indexOf(mm[1]), op: mm[2].toLowerCase(), v: sqlVal(mm[3]) }; });
  if (parts.some((p) => p.i < 0)) throw new Error("col");
  return (r) => parts.every(({ i, op, v }) => { const x = r[i]; if (op === "=") return x == v; if (op === "!=" || op === "<>") return x != v; if (op === ">") return x > v; if (op === "<") return x < v; if (op === ">=") return x >= v; if (op === "<=") return x <= v; if (op === "like") return new RegExp("^" + String(v).replace(/%/g, ".*").replace(/_/g, ".") + "$", "i").test(x); return false; });
}
function tbl(sess, name) {
  let db = sess.db, t = unq(name); if (t.includes(".")) [db, t] = t.split(".").map(unq);
  if (!db) return { e: "ERROR 1046 (3D000): No database selected" };
  if (!sess.my.dbs[db]) return { e: `ERROR 1049 (42000): Unknown database '${db}'` };
  if (!canDb(sess, db)) return { e: `ERROR 1142 (42000): command denied to user '${sess.acct.user}'@'${sess.acct.host}' for table \`${db}\`.\`${t}\`` };
  const T = sess.my.dbs[db].tables[t]; if (!T) return { e: `ERROR 1146 (42S02): Table '${db}.${t}' doesn't exist`, db, t };
  return { T, db, t };
}
function sqlStmt(sess, st) {
  const my = sess.my; const s = st.replace(/\s+/g, " ").trim(); let mm;
  const deny = (what) => ({ e: `ERROR 1227 (42000): Access denied; you need (at least one of) the ${what} privilege(s) for this operation` });
  if (/^help$|^\\h$/i.test(s)) return { msg: "（主な文）SHOW DATABASES; CREATE DATABASE 名前; USE 名前; CREATE TABLE ...; INSERT INTO ...; SELECT * FROM ...;\nCREATE USER 'ユーザー'@'ホスト' IDENTIFIED BY 'パスワード'; GRANT ALL PRIVILEGES ON DB名.* TO 'ユーザー'@'ホスト'; FLUSH PRIVILEGES; exit" };
  if (/^show databases$/i.test(s)) return { cols: ["Database"], rows: [["information_schema"], ...Object.keys(my.dbs).filter((d) => isSuper(sess) || canDb(sess, d)).sort().map((d) => [d]), ...(isSuper(sess) ? [["performance_schema"]] : [])] };
  if ((mm = s.match(/^use `?(\w+)`?$/i))) { if (!my.dbs[mm[1]]) return { e: `ERROR 1049 (42000): Unknown database '${mm[1]}'` }; if (!canDb(sess, mm[1])) return { e: `ERROR 1044 (42000): Access denied for user '${sess.acct.user}'@'${sess.acct.host}' to database '${mm[1]}'` }; sess.db = mm[1]; return { msg: "Database changed" }; }
  if ((mm = s.match(/^create (?:database|schema) (if not exists )?`?(\w+)`?(?: .*)?$/i))) { if (!isSuper(sess)) return { e: `ERROR 1044 (42000): Access denied for user '${sess.acct.user}'@'${sess.acct.host}' to database '${mm[2]}'` }; if (my.dbs[mm[2]]) return mm[1] ? { msg: "Query OK, 0 rows affected, 1 warning (0.000 sec)" } : { e: `ERROR 1007 (HY000): Can't create database '${mm[2]}'; database exists` }; my.dbs[mm[2]] = { tables: {} }; return { n: 1 }; }
  if ((mm = s.match(/^drop (?:database|schema) (if exists )?`?(\w+)`?$/i))) { if (!isSuper(sess)) return deny("DROP"); if (!my.dbs[mm[2]]) return mm[1] ? { n: 0 } : { e: `ERROR 1008 (HY000): Can't drop database '${mm[2]}'; database doesn't exist` }; if (my.dbs[mm[2]].sys) return { e: "ERROR 1044 (42000): mysql データベースは削除しないでください（演習環境で保護しています）" }; delete my.dbs[mm[2]]; if (sess.db === mm[2]) sess.db = null; my.grants = my.grants.filter((g) => g.db !== mm[2] || g.user === "root"); return { n: 0 }; }
  if (/^show tables$/i.test(s)) { if (!sess.db) return { e: "ERROR 1046 (3D000): No database selected" }; if (sess.db === "mysql") return { cols: ["Tables_in_mysql"], rows: [["db"], ["global_priv"], ["user"]] }; return { cols: [`Tables_in_${sess.db}`], rows: Object.keys(my.dbs[sess.db].tables).sort().map((t) => [t]) }; }
  if ((mm = s.match(/^create table (if not exists )?(`?[\w.]+`?) ?\((.+)\)(?: .*)?$/i))) {
    const r = tbl(sess, mm[2]); if (r.T) return mm[1] ? { msg: "Query OK, 0 rows affected, 1 warning (0.000 sec)" } : { e: `ERROR 1050 (42S01): Table '${r.t}' already exists` };
    if (!r.t) return r; const cols = []; let pk = null;
    for (const def of splitTop(mm[3])) {
      const d = def.trim(); let pm;
      if ((pm = d.match(/^primary key ?\(`?(\w+)`?\)$/i))) { pk = pm[1]; continue; }
      if (/^(unique|key|index|foreign|constraint)/i.test(d)) continue;
      const cm = d.match(/^`?(\w+)`? (\w+(?:\([\d, ]+\))?)(.*)$/); if (!cm) return { e: `ERROR 1064 (42000): You have an error in your SQL syntax near '${d.slice(0, 20)}'` };
      cols.push({ name: cm[1], type: cm[2].toLowerCase(), ai: /auto_increment/i.test(cm[3]), nn: /not null/i.test(cm[3]) || /primary key/i.test(cm[3]), def: (cm[3].match(/default (\S+)/i) || [])[1] });
      if (/primary key/i.test(cm[3])) pk = cm[1];
    }
    if (cols.some((c) => c.ai) && !pk) return { e: "ERROR 1075 (42000): Incorrect table definition; there can be only one auto column and it must be defined as a key" };
    my.dbs[r.db].tables[r.t] = { cols, pk, rows: [], ai: 1 }; return { n: 0 };
  }
  if ((mm = s.match(/^drop table (if exists )?(`?[\w.]+`?)$/i))) { const r = tbl(sess, mm[2]); if (!r.T) return mm[1] && r.t ? { n: 0 } : r; delete my.dbs[r.db].tables[r.t]; return { n: 0 }; }
  if ((mm = s.match(/^(?:desc|describe|show columns from) (`?[\w.]+`?)$/i))) { const r = tbl(sess, mm[1]); if (!r.T) return r; return { cols: ["Field", "Type", "Null", "Key", "Default", "Extra"], rows: r.T.cols.map((c) => [c.name, c.type, c.nn ? "NO" : "YES", r.T.pk === c.name ? "PRI" : "", c.def ?? "NULL", c.ai ? "auto_increment" : ""]) }; }
  if ((mm = s.match(/^insert into (`?[\w.]+`?) ?(?:\(([^)]*)\))? ?values ?(.+)$/i))) {
    const r = tbl(sess, mm[1]); if (!r.T) return r; const T = r.T;
    const names = mm[2] ? mm[2].split(",").map(unq) : T.cols.map((c) => c.name);
    for (const n of names) if (!T.cols.some((c) => c.name === n)) return { e: `ERROR 1054 (42S22): Unknown column '${n}' in 'field list'` };
    const tuples = splitTop(mm[3]).map((t) => t.trim().replace(/^\(|\)$/g, ""));
    const add = [];
    for (const tp of tuples) {
      const vals = splitTop(tp).map(sqlVal); if (vals.length !== names.length) return { e: "ERROR 1136 (21S01): Column count doesn't match value count at row 1" };
      const row = T.cols.map((c) => { const i = names.indexOf(c.name); let v = i >= 0 ? vals[i] : c.def !== undefined ? sqlVal(c.def) : null; if (c.ai && (v === null || v === undefined)) v = T.ai; return v; });
      for (const [k, c] of T.cols.entries()) { if (c.ai && typeof row[k] === "number") T.ai = Math.max(T.ai, row[k] + 1); if (c.nn && row[k] === null) return { e: `ERROR 1364 (HY000): Field '${c.name}' doesn't have a default value` }; if (/^int|^bigint|^smallint|^tinyint/.test(c.type) && row[k] !== null && typeof row[k] !== "number") return { e: `ERROR 1366 (22007): Incorrect integer value: '${row[k]}' for column \`${r.db}\`.\`${r.t}\`.\`${c.name}\` at row 1` }; }
      if (T.pk) { const pi = T.cols.findIndex((c) => c.name === T.pk); if ([...T.rows, ...add].some((x) => x[pi] === row[pi])) return { e: `ERROR 1062 (23000): Duplicate entry '${row[pi]}' for key 'PRIMARY'` }; }
      add.push(row);
    }
    T.rows.push(...add); return { n: add.length, extra: add.length > 1 ? `Records: ${add.length}  Duplicates: 0  Warnings: 0\n` : "" };
  }
  if ((mm = s.match(/^select (.+?) from (`?[\w.]+`?)(?: where (.+?))?(?: order by `?(\w+)`?( desc| asc)?)?(?: limit (\d+))?$/i))) {
    const tname = unq(mm[2]);
    if (/^mysql\.user$/i.test(tname) || (sess.db === "mysql" && /^user$/i.test(tname))) { if (!isSuper(sess)) return { e: `ERROR 1142 (42000): SELECT command denied to user '${sess.acct.user}'@'${sess.acct.host}' for table \`mysql\`.\`user\`` }; const all = ["User", "Host", "Password", "plugin"]; const rows = my.users.map((u) => [u.user, u.host, u.pw ? "*" + hex(40).toUpperCase() : u.sock ? "invalid" : "", u.sock ? "mysql_native_password, unix_socket" : "mysql_native_password"]); const want = mm[1].trim() === "*" ? all : mm[1].split(",").map((c) => unq(c)); const idx = want.map((w) => all.findIndex((a) => a.toLowerCase() === w.toLowerCase())); if (idx.some((i) => i < 0)) return { e: `ERROR 1054 (42S22): Unknown column '${want[idx.indexOf(-1)]}' in 'field list'` }; return { cols: want, rows: rows.map((r) => idx.map((i) => r[i])) }; }
    const r = tbl(sess, mm[2]); if (!r.T) return r; const T = r.T; const cn = T.cols.map((c) => c.name);
    let rows = T.rows.filter(whereFn(mm[3], cn));
    if (mm[4]) { const i = cn.indexOf(mm[4]); rows = rows.slice().sort((p, q) => (p[i] > q[i] ? 1 : p[i] < q[i] ? -1 : 0)); if (/desc/i.test(mm[5] || "")) rows.reverse(); }
    if (mm[6]) rows = rows.slice(0, +mm[6]);
    if (/^count\(\*\)$/i.test(mm[1].trim())) return { cols: ["COUNT(*)"], rows: [[rows.length]] };
    const want = mm[1].trim() === "*" ? cn : mm[1].split(",").map(unq); const idx = want.map((w) => cn.indexOf(w));
    if (idx.some((i) => i < 0)) return { e: `ERROR 1054 (42S22): Unknown column '${want[idx.indexOf(-1)]}' in 'field list'` };
    if (sess.remote) sess.from.track.dbSelectRemote = true;
    return { cols: want, rows: rows.map((x) => idx.map((i) => x[i])) };
  }
  if ((mm = s.match(/^select (.+)$/i))) { const items = splitTop(mm[1]).map((v) => v.trim()); const map = { "version()": sess.srv.dbVer ? sess.srv.dbVer.split(" ")[0] : "10.5.29-MariaDB", "now()": new Date().toISOString().slice(0, 19).replace("T", " "), "database()": sess.db, "user()": `${sess.user}@${sess.srcHost}`, "current_user()": `${sess.acct.user}@${sess.acct.host}`, "@@hostname": sess.srv.hostname, "1": 1 }; return { cols: items, rows: [items.map((v) => (v.toLowerCase() in map ? map[v.toLowerCase()] : sqlVal(v)))] }; }
  if ((mm = s.match(/^update (`?[\w.]+`?) set (.+?)(?: where (.+))?$/i))) { const r = tbl(sess, mm[1]); if (!r.T) return r; const cn = r.T.cols.map((c) => c.name); const sets = splitTop(mm[2]).map((x) => { const [k, ...v] = x.split("="); return [cn.indexOf(unq(k)), sqlVal(v.join("="))]; }); if (sets.some(([i]) => i < 0)) return { e: "ERROR 1054 (42S22): Unknown column in 'field list'" }; const f = whereFn(mm[3], cn); let n = 0; for (const row of r.T.rows) if (f(row)) { sets.forEach(([i, v]) => (row[i] = v)); n++; } return { n, extra: `Rows matched: ${n}  Changed: ${n}  Warnings: 0\n` }; }
  if ((mm = s.match(/^delete from (`?[\w.]+`?)(?: where (.+))?$/i))) { const r = tbl(sess, mm[1]); if (!r.T) return r; const f = whereFn(mm[2], r.T.cols.map((c) => c.name)); const before = r.T.rows.length; r.T.rows = r.T.rows.filter((x) => !f(x)); return { n: before - r.T.rows.length }; }
  if ((mm = s.match(/^create user (if not exists )?(\S+) identified by '([^']*)'$/i))) { if (!isSuper(sess)) return deny("CREATE USER"); const ac = parseAcct(mm[2]); if (my.users.some((u) => u.user === ac.user && u.host === ac.host)) return mm[1] ? { n: 0 } : { e: `ERROR 1396 (HY000): Operation CREATE USER failed for '${ac.user}'@'${ac.host}'` }; my.users.push({ user: ac.user, host: ac.host, pw: mm[3] }); return { n: 0 }; }
  if ((mm = s.match(/^create user (\S+)$/i))) { if (!isSuper(sess)) return deny("CREATE USER"); const ac = parseAcct(mm[1]); my.users.push({ user: ac.user, host: ac.host, pw: null }); return { n: 0, extra: "（注意）パスワードなしのユーザーになりました。IDENTIFIED BY 'パスワード' を付けるのが普通です\n" }; }
  if ((mm = s.match(/^drop user (if exists )?(\S+)$/i))) { if (!isSuper(sess)) return deny("CREATE USER"); const ac = parseAcct(mm[2]); const i = my.users.findIndex((u) => u.user === ac.user && u.host === ac.host); if (i < 0) return mm[1] ? { n: 0 } : { e: `ERROR 1396 (HY000): Operation DROP USER failed for '${ac.user}'@'${ac.host}'` }; my.users.splice(i, 1); my.grants = my.grants.filter((g) => !(g.user === ac.user && g.host === ac.host)); return { n: 0 }; }
  if ((mm = s.match(/^(?:alter user (\S+) identified by '([^']*)'|set password for (\S+) ?= ?password\('([^']*)'\))$/i))) { if (!isSuper(sess)) return deny("CREATE USER"); const ac = parseAcct(mm[1] || mm[3]); const u = my.users.find((q) => q.user === ac.user && q.host === ac.host); if (!u) return { e: `ERROR 1396 (HY000): Operation ALTER USER failed for '${ac.user}'@'${ac.host}'` }; u.pw = mm[2] ?? mm[4]; return { n: 0 }; }
  if ((mm = s.match(/^grant (.+?) on (\S+) to (\S+)(?: identified by '([^']*)')?(?: with grant option)?$/i))) {
    if (!isSuper(sess)) return deny("GRANT");
    const db = unq(mm[2].split(".")[0]); const ac = parseAcct(mm[3]);
    if (db !== "*" && !my.dbs[db]) return { e: `ERROR 1049 (42000): Unknown database '${db}'（先に CREATE DATABASE）` };
    let u = my.users.find((q) => q.user === ac.user && q.host === ac.host);
    if (!u) { if (mm[4] === undefined) return { e: `ERROR 1133 (28000): Can't find any matching row in the user table（先に CREATE USER '${ac.user}'@'${ac.host}' IDENTIFIED BY '...'）` }; u = { user: ac.user, host: ac.host, pw: mm[4] }; my.users.push(u); }
    else if (mm[4] !== undefined) u.pw = mm[4];
    const privs = mm[1].toUpperCase().split(",").map((x) => x.trim()).map((x) => (x === "ALL" ? "ALL PRIVILEGES" : x));
    const g = my.grants.find((q) => q.user === ac.user && q.host === ac.host && q.db === db);
    if (g) g.privs = [...new Set([...g.privs, ...privs])]; else my.grants.push({ user: ac.user, host: ac.host, db, privs });
    return { n: 0 };
  }
  if ((mm = s.match(/^revoke (.+?) on (\S+) from (\S+)$/i))) { if (!isSuper(sess)) return deny("GRANT"); const db = unq(mm[2].split(".")[0]); const ac = parseAcct(mm[3]); my.grants = my.grants.filter((g) => !(g.user === ac.user && g.host === ac.host && g.db === db)); return { n: 0 }; }
  if ((mm = s.match(/^show grants(?: for (\S+))?$/i))) {
    const ac = mm[1] && !/current_user/i.test(mm[1]) ? parseAcct(mm[1]) : sess.acct;
    if (mm[1] && !isSuper(sess) && !(ac.user === sess.acct.user && ac.host === sess.acct.host)) return { e: `ERROR 1044 (42000): Access denied for user '${sess.acct.user}'@'${sess.acct.host}' to database 'mysql'` };
    const u = my.users.find((q) => q.user === ac.user && q.host === ac.host); if (!u) return { e: `ERROR 1141 (42000): There is no such grant defined for user '${ac.user}' on host '${ac.host}'` };
    const gs = my.grants.filter((g) => g.user === ac.user && g.host === ac.host);
    const rows = [[`GRANT ${gs.some((g) => g.db === "*") ? gs.find((g) => g.db === "*").privs.join(", ") : "USAGE"} ON *.* TO \`${ac.user}\`@\`${ac.host}\`${u.pw ? " IDENTIFIED BY PASSWORD '*" + hex(40).toUpperCase() + "'" : ""}${u.sock ? " IDENTIFIED VIA mysql_native_password USING 'invalid' OR unix_socket" : ""}${gs.some((g) => g.db === "*" && g.opt) ? " WITH GRANT OPTION" : ""}`], ...gs.filter((g) => g.db !== "*").map((g) => [`GRANT ${g.privs.join(", ")} ON \`${g.db}\`.* TO \`${ac.user}\`@\`${ac.host}\``])];
    return { cols: [`Grants for ${ac.user}@${ac.host}`], rows };
  }
  if (/^flush privileges$/i.test(s)) { if (!isSuper(sess)) return deny("RELOAD"); sess.srv.track.flushed = true; return { n: 0 }; }
  if (/^(begin|start transaction)$/i.test(s)) { sess.tx = clone(my.dbs); return { n: 0 }; }
  if (/^commit$/i.test(s)) { sess.tx = null; return { n: 0 }; }
  if (/^rollback$/i.test(s)) { if (sess.tx) { my.dbs = sess.tx; sess.my = my; sess.srv.mysql.dbs = sess.tx; sess.tx = null; } return { n: 0 }; }
  if ((mm = s.match(/^show variables like '([^']+)'$/i))) { const vars = { bind_address: "", port: 3306, datadir: "/var/lib/mysql/", version: "10.5.22-MariaDB", character_set_server: "latin1", innodb_buffer_pool_size: 134217728, max_connections: 151, autocommit: "ON" }; const re = new RegExp("^" + mm[1].replace(/%/g, ".*").replace(/_/g, "_") + "$", "i"); return { cols: ["Variable_name", "Value"], rows: Object.entries(vars).filter(([k]) => re.test(k)) }; }
  if (/^status$|^\\s$/i.test(s)) return { msg: `--------------\nmysql  Ver 15.1 Distrib 10.5.22-MariaDB\n\nCurrent database:\t${sess.db || ""}\nCurrent user:\t\t${sess.user}@${sess.srcHost}\nConnection:\t\t${sess.remote ? sess.srv.hostname + " via TCP/IP" : "Localhost via UNIX socket"}\nServer version:\t\t${sess.srv.dbVer || "10.5.29-MariaDB MariaDB Server"}\n--------------` };
  return { e: `ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MariaDB server version for the right syntax to use near '${s.slice(0, 40)}' at line 1\n（演習環境で扱える文は help; で確認できます）` };
}

// mysql_secure_installation（対話）
CMD.mysql_secure_installation = CMD["mariadb-secure-installation"] = (x) => {
  const m = x.m; if (!m.pkgs.includes("mariadb105-server")) return E("-bash: mysql_secure_installation: コマンドが見つかりません（dnf install mariadb105-server）", 127);
  if (!isRoot(x)) return E("（root で実行してください: sudo mysql_secure_installation）");
  if (!SVCactive(m, "mariadb")) return E("\nNOTE: RUNNING ALL PARTS OF THIS SCRIPT IS RECOMMENDED FOR ALL MariaDB\n\nEnter current password for root (enter for none):\nERROR 2002 (HY000): Can't connect to local server through socket '/var/lib/mysql/mysql.sock' (2)\n（先に systemctl enable --now mariadb で起動します）");
  const my = m.mysql; const root = my.users.find((u) => u.user === "root" && u.host === "localhost");
  const yes = (v) => !/^n/i.test(v.trim());
  const step = (text, fn, secret) => ({ o: "", c: 0, prompt: { text, secret, fn } });
  const fin = () => { my.secured = my.users.every((u) => u.user !== "") && !my.dbs.test; m.track.secureInst = true; return R("\nCleaning up...\n\nAll done!  If you've completed all of the above steps, your MariaDB\ninstallation should now be secure.\n\nThanks for using MariaDB!\n"); };
  const s6 = () => step("Reload privilege tables now? [Y/n]", (v) => { const f = fin(); return { o: (yes(v) ? " ... Success!\n" : " ... skipping.\n") + f.o, c: 0 }; });
  const s5 = () => step("Remove test database and access to it? [Y/n]", (v) => { let t = ""; if (yes(v)) { delete my.dbs.test; my.grants = my.grants.filter((g) => g.db !== "test"); t = " - Dropping test database...\n ... Success!\n - Removing privileges on test database...\n ... Success!\n\n"; } else t = " ... skipping.\n\n"; const n = s6(); n.o = t + "Reloading the privilege tables will ensure that all changes made so far\nwill take effect immediately.\n\n"; return n; });
  const s4 = () => step("Disallow root login remotely? [Y/n]", (v) => { let t = ""; if (yes(v)) { my.users = my.users.filter((u) => !(u.user === "root" && !["localhost", "127.0.0.1", "::1"].includes(u.host))); t = " ... Success!\n\n"; } else t = " ... skipping.\n\n"; const n = s5(); n.o = t + "By default, MariaDB comes with a database named 'test' that anyone can\naccess.  This is also intended only for testing, and should be removed\nbefore moving into a production environment.\n\n"; return n; });
  const s3 = () => step("Remove anonymous users? [Y/n]", (v) => { let t = ""; if (yes(v)) { my.users = my.users.filter((u) => u.user !== ""); my.grants = my.grants.filter((g) => g.user !== ""); t = " ... Success!\n\n"; } else t = " ... skipping.\n\n"; const n = s4(); n.o = t + "Normally, root should only be allowed to connect from 'localhost'.  This\nensures that someone cannot guess at the root password from the network.\n\n"; return n; });
  const afterPw = (t) => { const n = s3(); n.o = t + "By default, a MariaDB installation has an anonymous user, allowing anyone\nto log into MariaDB without having to have a user account created for\nthem.  This is intended only for testing, and to make the installation\ngo a bit smoother.  You should remove them before moving into a\nproduction environment.\n\n"; return n; };
  const s2 = () => step("Change the root password? [Y/n]", (v) => { if (!yes(v)) return afterPw(" ... skipping.\n\n"); return step("New password:", (p1) => step("Re-enter new password:", (p2) => { if (p1 !== p2 || !p1) return afterPw("Sorry, passwords do not match.\n\n"); root.pw = p1; m.track.dbRootPw = true; return afterPw("Password updated successfully!\nReloading privilege tables..\n ... Success!\n\n"); }, true), true); });
  const s1 = () => step("Switch to unix_socket authentication [Y/n]", (v) => { const n = s2(); n.o = (yes(v) ? "Enabled successfully!\nReloading privilege tables..\n ... Success!\n\n" : " ... skipping.\n\n") + "You already have your root account protected, so you can safely answer 'n'.\n\n"; return n; });
  return { o: "\nNOTE: RUNNING ALL PARTS OF THIS SCRIPT IS RECOMMENDED FOR ALL MariaDB\n      SERVERS IN PRODUCTION USE!  PLEASE READ EACH STEP CAREFULLY!\n\nIn order to log into MariaDB to secure it, we'll need the current\npassword for the root user. If you've just installed MariaDB, and\nhaven't set the root password yet, you should just press enter here.\n\n", c: 0, prompt: { text: "Enter current password for root (enter for none):", secret: true, fn: (p) => { if (root.pw && p !== root.pw) return E("ERROR 1045 (28000): Access denied for user 'root'@'localhost' (using password: YES)"); const n = s1(); n.o = "OK, successfully used password, moving on...\n\nSetting the root password or using the unix_socket ensures that nobody\ncan log into the MariaDB root user without the proper authorisation.\n\n"; return n; } } };
};
