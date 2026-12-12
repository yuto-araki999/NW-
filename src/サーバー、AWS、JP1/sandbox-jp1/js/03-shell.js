// ===== シェル（コマンドの解釈と実行） =====
const R = (o = "", e = "", c = 0) => ({ o, e, c: e && !c ? 1 : c });
const E = (e, c = 1) => ({ o: "", e, c });
const isRoot = (x) => x.user === "root";
const needRoot = (x, cmd) => (isRoot(x) ? null : E(`${cmd}: この操作には root 権限が必要です（sudo を付けてください）`));
const home = (m, u) => (m.users[u] ? m.users[u].home : "/");

function canWrite(m, user, p) {
  if (user === "root") return true;
  const h = home(m, user);
  return p === h || p.startsWith(h + "/") || p.startsWith("/tmp/");
}
function canRead(m, user, p) {
  if (user === "root") return true;
  if (p === "/etc/shadow" || p.startsWith("/root")) return false;
  const n = m.fs[p];
  if (n && /^\d+$/.test(n.mode) && n.mode.length >= 3 && +n.mode.slice(-1) < 4 && n.u !== user) return false;
  return true;
}

// ---- 字句解析 ----
function tokenize(s) {
  const out = []; let cur = "", q = null, quoted = false, has = false;
  const push = () => { if (has) out.push({ v: cur, q: quoted }); cur = ""; quoted = false; has = false; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q) { q = null; } else if (ch === "\\" && q === '"' && i + 1 < s.length && '"\\$'.includes(s[i + 1])) { cur += s[++i]; } else cur += ch; continue; }
    if (ch === "'" || ch === '"') { q = ch; quoted = true; has = true; continue; }
    if (ch === "\\" && i + 1 < s.length) { cur += s[++i]; has = true; continue; }
    if (/\s/.test(ch)) { push(); continue; }
    if (ch === "|" && s[i + 1] === "|") { push(); out.push({ op: "||" }); i++; continue; }
    if (ch === "&" && s[i + 1] === "&") { push(); out.push({ op: "&&" }); i++; continue; }
    if (ch === "|" || ch === ";") { push(); out.push({ op: ch }); continue; }
    if (ch === "2" && s[i + 1] === ">" && !has) { push(); if (s[i + 2] === "&" && s[i + 3] === "1") { out.push({ op: "2>&1" }); i += 3; } else { out.push({ op: "2>" }); i++; } continue; }
    if (ch === ">") { push(); if (s[i + 1] === ">") { out.push({ op: ">>" }); i++; } else out.push({ op: ">" }); continue; }
    if (ch === "<") { push(); out.push({ op: "<" }); continue; }
    cur += ch; has = true;
  }
  if (q) return { err: "構文エラー: 引用符が閉じていません" };
  push();
  return out;
}
function globExpand(m, cwd, tok, hm) {
  if (tok.q || !/[*?]/.test(tok.v)) return [tok.v.replace(/^~(?=\/|$)/, hm)];
  const p = normPath(cwd, tok.v, hm), dir = parentOf(p), pat = baseOf(p);
  const re = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
  const hits = Object.keys(m.fs).filter((k) => parentOf(k) === dir && k !== dir && re.test(baseOf(k)) && !baseOf(k).startsWith(".")).sort();
  if (!hits.length) return [tok.v];
  const rel = !tok.v.startsWith("/") && !tok.v.startsWith("~");
  return hits.map((h) => (rel ? (dir === cwd ? baseOf(h) : h) : h));
}

// ---- 実行 ----
function shell(m, line, asUser) {
  line = line.replace(/^\s+|\s+$/g, "");
  if (!line) return R();
  const x = { m, user: asUser || m.user, line };
  // コマンド置換 $(...)
  let guard = 0;
  while (/\$\(([^()]*)\)/.test(line) && guard++ < 5) line = line.replace(/\$\(([^()]*)\)/, (_, c) => (shell(m, c, x.user).o || "").trim());
  line = line.replace(/\$\{?(HOME|USER|PWD|HOSTNAME)\}?/g, (_, v) => ({ HOME: home(m, x.user), USER: x.user, PWD: m.cwd, HOSTNAME: m.hostname }[v]));
  const toks = tokenize(line);
  if (toks.err) return E("-bash: " + toks.err);
  // && || ; で分割
  const chains = []; let cur = [], op = null;
  for (const t of toks) { if (t.op === "&&" || t.op === "||" || t.op === ";") { chains.push({ toks: cur, op }); op = t.op; cur = []; } else cur.push(t); }
  chains.push({ toks: cur, op });
  let out = "", errs = "", last = { c: 0 }, prompt = null, extra = {};
  for (const ch of chains) {
    if (!ch.toks.length) continue;
    if (ch.op === "&&" && last.c !== 0) continue;
    if (ch.op === "||" && last.c === 0) continue;
    last = runPipeline(x, ch.toks);
    out += last.o || ""; errs += last.e || "";
    if (last.prompt) { prompt = last.prompt; break; }
    for (const k of ["editor", "clear", "sql", "reboot", "switch", "power"]) if (last[k]) extra[k] = last[k];
  }
  return { o: out, e: errs, c: last.c, prompt, ...extra };
}
function runPipeline(x, toks) {
  const cmds = []; let cur = [];
  for (const t of toks) { if (t.op === "|") { cmds.push(cur); cur = []; } else cur.push(t); }
  cmds.push(cur);
  let stdin = null, res = R(), allErr = "";
  for (let i = 0; i < cmds.length; i++) {
    res = runCmd(x, cmds[i], stdin, i < cmds.length - 1);
    if (res.prompt || res.editor || res.sql) return res;
    allErr += res.e || "";
    stdin = res.o || "";
  }
  return { ...res, e: allErr };
}
function runCmd(x, toks, stdin, piped) {
  const m = x.m;
  const words = []; let outF = null, app = false, errNull = false, mergeErr = false, inF = null;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.op === ">" || t.op === ">>") { outF = toks[i + 1] && toks[i + 1].v; app = t.op === ">>"; i++; continue; }
    if (t.op === "2>") { errNull = true; i++; continue; }
    if (t.op === "2>&1") { mergeErr = true; continue; }
    if (t.op === "<") { inF = toks[i + 1] && toks[i + 1].v; i++; continue; }
    words.push(...globExpand(m, m.cwd, t, home(m, x.user)));
  }
  if (inF) { const p = normPath(m.cwd, inF, home(m, x.user)); stdin = readF(m, p); if (stdin == null) return E(`-bash: ${inF}: そのようなファイルやディレクトリはありません`); }
  if (!words.length && outF) words.push(":");
  let res;
  const name = words[0];
  if (name === "sudo") {
    if (words.length === 1) return E("usage: sudo command");
    if (x.user !== "root" && !(m.sudoOk || {})[x.user]) {
      const u = m.users[x.user];
      return { o: "", c: 0, prompt: { text: `[sudo] ${x.user} のパスワード:`, secret: true, fn: (p) => { if (u && u.pwv && p !== u.pwv) { log(m, "sudo", `pam_unix(sudo:auth): authentication failure; user=${x.user}`, "err"); return E("申し訳ありません、もう一度試してください。\nsudo: 1 回パスワードの試行を誤りました"); } (m.sudoOk = m.sudoOk || {})[x.user] = true; return shell(m, x.line, x.user); } } };
    }
    if (!inGroup(m, x.user, "wheel")) { log(m, "sudo", `${x.user} : user NOT in sudoers ; COMMAND=${words.slice(1).join(" ")}`, "err"); return E(`${x.user} は sudoers ファイル内にありません。この事象は記録・報告されます。`); }
    if (["-i", "-s", "-I"].includes(words[1])) { m.userStack.push({ user: x.user, cwd: m.cwd }); m.user = "root"; if (words[1] !== "-s") m.cwd = "/root"; log(m, "sudo", `${x.user} : TTY=pts/0 ; PWD=${m.cwd} ; USER=root ; COMMAND=/bin/bash`); return R(); }
    log(m, "sudo", `${x.user} : TTY=pts/0 ; PWD=${m.cwd} ; USER=root ; COMMAND=${words.slice(1).join(" ")}`);
    const sx = { m, user: "root", via: x.user };
    res = exec(sx, words.slice(1), stdin);
    if (words[1] === "whoami" && x.user !== "root") m.track.sudoOk = (m.track.sudoOk || []).concat(x.user);
    if (outF) return redirect({ ...x }, res, outF, app, errNull, mergeErr);
    return post(res, errNull, mergeErr);
  }
  res = exec(x, words, stdin);
  if (outF && !res.prompt && !res.editor) return redirect(x, res, outF, app, errNull, mergeErr);
  return post(res, errNull, mergeErr);
}
function post(res, errNull, mergeErr) { if (errNull) res = { ...res, e: "" }; if (mergeErr) res = { ...res, o: (res.o || "") + (res.e || ""), e: "" }; return res; }
function redirect(x, res, f, app, errNull, mergeErr) {
  const m = x.m;
  if (f === "/dev/null") return post({ ...res, o: "" }, errNull, mergeErr);
  const p = normPath(m.cwd, f, home(m, x.user));
  if (!canWrite(m, x.user, p)) return E(`-bash: ${f}: 許可がありません`);
  if (m.fs[p] && m.fs[p].t === "d") return E(`-bash: ${f}: ディレクトリです`);
  if (!m.fs[parentOf(p)]) return E(`-bash: ${f}: そのようなファイルやディレクトリはありません`);
  const prev = readF(m, p) || "";
  const data = mergeErr ? (res.o || "") + (res.e || "") : res.o || "";
  if (p in DYN) return E(`-bash: ${f}: 演習環境ではこのファイルは直接書き換えられません（専用のコマンドを使います）`);
  const n = m.fs[p];
  wfile(m, p, app ? prev + data : data, n ? {} : { u: x.user, g: x.user === "root" ? "root" : x.user });
  if (!app && m.fs[p].size) delete m.fs[p].size;
  return { o: "", e: mergeErr || errNull ? "" : res.e || "", c: res.c };
}

function flags(args) { const f = new Set(), pos = [], kv = {}; for (const a of args) { if (/^--[\w-]+=/.test(a)) { const [k, ...v] = a.slice(2).split("="); kv[k] = v.join("="); } else if (a.startsWith("--")) f.add(a.slice(2)); else if (/^-[A-Za-z]+$/.test(a) && !/^-\d/.test(a)) a.slice(1).split("").forEach((c) => f.add(c)); else pos.push(a); } return { f, pos, kv }; }
function exec(x, w, stdin) {
  let name = w[0]; const args = w.slice(1);
  if (name && name.includes("/") && typeof pathCmd === "function") { const pc = pathCmd(x, name); if (pc) return pc(x, args, stdin); }
  const fn = CMD[name];
  if (!fn) {
    const pk = PKG_PROVIDES[name];
    if (pk && !x.m.pkgs.includes(pk)) return E(`-bash: ${name}: コマンドが見つかりません\n（パッケージ ${pk} をインストールすると使えます: dnf install ${pk}）`, 127);
    return E(`-bash: ${name}: コマンドが見つかりません`, 127);
  }
  if (x.m.emergency && !EMERG_OK.includes(name)) return E(`${name}: 緊急モードのため使えません。/etc/fstab を直して「systemctl default」または「reboot」を実行してください`);
  try { return fn(x, args, stdin) || R(); } catch (err) { return E(`${name}: 内部エラー（${err.message}）`); }
}
const EMERG_OK = ["vi", "vim", "nano", "cat", "ls", "cd", "pwd", "mount", "umount", "systemctl", "reboot", "journalctl", "lsblk", "blkid", "echo", "grep", "head", "tail", "cp", "mv", "sed", "findmnt", "lvs", "vgs", "pvs", "clear", "help", "df", "history", "whoami", "less", "more"];

const lsLine = (m, p, n, long, Z, hr) => {
  const nm = baseOf(p) || "/";
  if (!long) return Z ? `${"unconfined_u:object_r:" + n.ctx + ":s0"} ${nm}` : nm;
  const mode = (n.t === "d" ? "d" : "-") + permStr(n.mode);
  const size = n.t === "d" ? 4096 : n.size ? Math.round(n.size * 1073741824) : (n.c || "").length;
  const sz = hr ? (size < 1024 ? String(size) : gib(size / 1073741824)) : String(size);
  return `${mode}. 1 ${(n.u || "root").padEnd(6)} ${(n.g || "root").padEnd(6)} ${sz.padStart(8)} Nov 30 08:20 ${nm}` + (Z ? `  unconfined_u:object_r:${n.ctx}:s0` : "");
};
function permStr(mode) { const s = String(mode).slice(-3); let r = ""; for (const d of s) { const n = +d; r += (n & 4 ? "r" : "-") + (n & 2 ? "w" : "-") + (n & 1 ? "x" : "-"); } if (String(mode).length === 4 && String(mode)[0] === "1") r = r.slice(0, 8) + "t"; return r; }
const children = (m, d) => Object.keys(m.fs).filter((k) => k !== d && parentOf(k) === d).sort();
const srcFor = (x, s) => (s == null ? "" : s);
function filesOrStdin(x, files, stdin, cmd) {
  if (!files.length) return { text: stdin || "" };
  let t = "", err = "";
  for (const f of files) {
    const p = normPath(x.m.cwd, f, home(x.m, x.user));
    if (x.m.fs[p] && x.m.fs[p].t === "d") { err += `${cmd}: ${f}: ディレクトリです\n`; continue; }
    if (!canRead(x.m, x.user, p)) { err += `${cmd}: ${f}: 許可がありません\n`; continue; }
    const c = readF(x.m, p);
    if (c == null) { err += `${cmd}: ${f}: そのようなファイルやディレクトリはありません\n`; continue; }
    if (x.m.fs[p] && x.m.fs[p].size && !c) { t += `（${gib(x.m.fs[p].size)}B の大きなログファイル。中身の表示は省略）\n`; continue; }
    t += c;
  }
  return { text: t, err };
}

const CMD = {};
const def = (names, fn) => names.split(" ").forEach((n) => (CMD[n] = fn));

// ---------- 基本 ----------
def(":", () => R());
def("true", () => R());
def("false", () => R("", "", 1));
def("pwd", (x) => R(x.m.cwd + "\n"));
def("cd", (x, a) => {
  const p = normPath(x.m.cwd, a[0] || "~", home(x.m, x.user));
  if (!x.m.fs[p]) return E(`-bash: cd: ${a[0]}: そのようなファイルやディレクトリはありません`);
  if (x.m.fs[p].t !== "d") return E(`-bash: cd: ${a[0]}: ディレクトリではありません`);
  if (!isRoot(x) && p.startsWith("/root")) return E(`-bash: cd: ${a[0]}: 許可がありません`);
  x.m.cwd = p; return R();
});
def("ls", (x, a) => {
  const { f, pos } = flags(a); const m = x.m; const long = f.has("l"), all = f.has("a"), Z = f.has("Z"), d = f.has("d");
  const targets = pos.length ? pos : ["."];
  let out = "", err = "";
  for (const t of targets) {
    const p = normPath(m.cwd, t, home(m, x.user)); const n = m.fs[p];
    if (!n) { err += `ls: '${t}' にアクセスできません: そのようなファイルやディレクトリはありません\n`; continue; }
    if (!isRoot(x) && p.startsWith("/root")) { err += `ls: ディレクトリ '${t}' を開くことが出来ません: 許可がありません\n`; continue; }
    if (n.t === "f" || d) { out += lsLine(m, p, n, long, Z, f.has("h")) + "\n"; continue; }
    if (targets.length > 1) out += t + ":\n";
    const ch = children(m, p).filter((k) => all || !baseOf(k).startsWith("."));
    if (long) out += `合計 ${ch.length * 4}\n` + ch.map((k) => lsLine(m, k, m.fs[k], true, Z, f.has("h"))).join("\n") + (ch.length ? "\n" : "");
    else out += ch.map((k) => lsLine(m, k, m.fs[k], false, Z)).join(Z ? "\n" : "  ") + (ch.length ? "\n" : "");
  }
  return R(out, err);
});
def("ll", (x, a) => CMD.ls(x, ["-l", ...a]));
def("cat less more", (x, a, s) => { const r = filesOrStdin(x, a.filter((v) => !v.startsWith("-")), s, "cat"); return R(r.text, r.err); });
def("echo", (x, a) => { let n = false; if (a[0] === "-n") { n = true; a = a.slice(1); } if (a[0] === "-e") a = a.slice(1); return R(a.join(" ").replace(/\\n/g, "\n").replace(/\\t/g, "\t") + (n ? "" : "\n")); });
def("printf", (x, a) => R((a[0] || "").replace(/\\n/g, "\n").replace(/%s/g, () => a.splice(1, 1)[0] || "")));
def("touch", (x, a) => { for (const f of a.filter((v) => !v.startsWith("-"))) { const p = normPath(x.m.cwd, f, home(x.m, x.user)); if (!canWrite(x.m, x.user, p)) return E(`touch: '${f}' に触れません: 許可がありません`); if (!x.m.fs[parentOf(p)]) return E(`touch: '${f}' に触れません: そのようなファイルやディレクトリはありません`); if (!x.m.fs[p]) wfile(x.m, p, "", { u: x.user, g: x.user }); } return R(); });
def("mkdir", (x, a) => { const { f, pos } = flags(a); for (const d of pos) { const p = normPath(x.m.cwd, d, home(x.m, x.user)); if (!canWrite(x.m, x.user, p)) return E(`mkdir: ディレクトリ '${d}' を作成できません: 許可がありません`); if (x.m.fs[p]) { if (!f.has("p")) return E(`mkdir: ディレクトリ '${d}' を作成できません: ファイルが存在します`); continue; } if (!x.m.fs[parentOf(p)] && !f.has("p")) return E(`mkdir: ディレクトリ '${d}' を作成できません: そのようなファイルやディレクトリはありません`); mkdirp(x.m, p, x.user === "root" ? "root" : x.user); } return R(); });
def("rmdir", (x, a) => { for (const d of a) { const p = normPath(x.m.cwd, d, home(x.m, x.user)); if (children(x.m, p).length) return E(`rmdir: '${d}' を削除できません: ディレクトリは空ではありません`); delete x.m.fs[p]; } return R(); });
def("rm", (x, a) => {
  const { f, pos } = flags(a); const m = x.m; let err = "";
  for (const t of pos) {
    const p = normPath(m.cwd, t, home(m, x.user)); const n = m.fs[p];
    if (!n) { if (!f.has("f")) err += `rm: '${t}' を削除できません: そのようなファイルやディレクトリはありません\n`; continue; }
    if (!canWrite(m, x.user, p)) { err += `rm: '${t}' を削除できません: 許可がありません\n`; continue; }
    if (["/", "/etc", "/usr", "/var", "/boot", "/root", "/home"].includes(p)) { err += `rm: '${p}' の削除は演習環境では止めています\n`; continue; }
    if (n.t === "d" && !f.has("r") && !f.has("R")) { err += `rm: '${t}' を削除できません: ディレクトリです\n`; continue; }
    const victims = Object.keys(m.fs).filter((k) => k === p || k.startsWith(p + "/"));
    for (const k of victims) {
      const node = m.fs[k];
      if (node.held && SVCactive(m, node.held)) m.held.push({ mnt: mountOf(m, k), size: node.size || 0, proc: node.held, path: k });
      delete m.fs[k];
    }
  }
  return R("", err);
});
def("cp", (x, a) => {
  const { f, pos } = flags(a); const m = x.m;
  if (pos.length < 2) return E("cp: オペランドがありません");
  const dst = normPath(m.cwd, pos[pos.length - 1], home(m, x.user));
  for (const s of pos.slice(0, -1)) {
    const sp = normPath(m.cwd, s, home(m, x.user)); const n = m.fs[sp];
    if (!n) return E(`cp: '${s}' の stat に失敗しました: そのようなファイルやディレクトリはありません`);
    let tp = m.fs[dst] && m.fs[dst].t === "d" ? dst + "/" + baseOf(sp) : dst;
    if (!canWrite(m, x.user, tp)) return E(`cp: 通常ファイル '${tp}' を作成できません: 許可がありません`);
    if (n.t === "d") { if (!f.has("r") && !f.has("a")) return E(`cp: -r が指定されていません。ディレクトリ '${s}' を省略します`); for (const k of Object.keys(m.fs).filter((k) => k === sp || k.startsWith(sp + "/"))) { const nn = clone(m.fs[k]); nn.ctx = defCtx(m, tp + k.slice(sp.length)); m.fs[tp + k.slice(sp.length)] = nn; } continue; }
    const nn = clone(n); nn.ctx = f.has("a") || f.has("p") ? n.ctx : defCtx(m, tp); if (!f.has("p") && !f.has("a")) { nn.u = x.user; nn.g = x.user === "root" ? "root" : x.user; }
    mkdirp(m, parentOf(tp)); m.fs[tp] = nn;
  }
  return R();
});
def("mv", (x, a) => {
  const { pos } = flags(a); const m = x.m;
  if (pos.length < 2) return E("mv: オペランドがありません");
  const dst = normPath(m.cwd, pos[pos.length - 1], home(m, x.user));
  for (const s of pos.slice(0, -1)) {
    const sp = normPath(m.cwd, s, home(m, x.user));
    if (!m.fs[sp]) return E(`mv: '${s}' の stat に失敗しました: そのようなファイルやディレクトリはありません`);
    const tp = m.fs[dst] && m.fs[dst].t === "d" ? dst + "/" + baseOf(sp) : dst;
    if (!canWrite(m, x.user, tp) || !canWrite(m, x.user, sp)) return E(`mv: '${s}' から '${tp}' へ移動できません: 許可がありません`);
    for (const k of Object.keys(m.fs).filter((k) => k === sp || k.startsWith(sp + "/"))) { m.fs[tp + k.slice(sp.length)] = m.fs[k]; delete m.fs[k]; } // SELinux ラベルは引き継ぐ
  }
  return R();
});
def("head", (x, a, s) => { const { pos } = flags(a); let n = 10; const i = a.indexOf("-n"); if (i >= 0) n = +a[i + 1]; else { const mm = a.find((v) => /^-\d+$/.test(v)); if (mm) n = +mm.slice(1); } const files = pos.filter((v) => !/^\d+$/.test(v) || i < 0); const r = filesOrStdin(x, files, s, "head"); return R(r.text.split("\n").slice(0, n).join("\n") + "\n", r.err); });
def("tail", (x, a, s) => { let n = 10; const i = a.indexOf("-n"); if (i >= 0) n = +a[i + 1]; else { const mm = a.find((v) => /^-\d+$/.test(v)); if (mm) n = +mm.slice(1); } const files = a.filter((v, k) => !v.startsWith("-") && k !== i + 1); const r = filesOrStdin(x, files, s, "tail"); const lines = r.text.replace(/\n$/, "").split("\n"); return R(lines.slice(-n).join("\n") + "\n" + (a.includes("-f") ? "（-f：演習環境では最新の行だけを表示しました）\n" : ""), r.err); });
def("grep", (x, a, s) => {
  const { f, pos } = flags(a); const pat = pos[0]; if (pat == null) return E("使用法: grep [OPTION]... PATTERNS [FILE]...");
  let re; try { re = new RegExp(pat.replace(/\\\|/g, "|").replace(/\\\(/g, "(").replace(/\\\)/g, ")"), f.has("i") ? "i" : ""); } catch { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); }
  const r = filesOrStdin(x, pos.slice(1), s, "grep");
  let lines = r.text.split("\n").filter((l, i, arr) => !(i === arr.length - 1 && l === ""));
  lines = lines.map((l, i) => [l, i + 1]).filter(([l]) => re.test(l) !== f.has("v"));
  if (f.has("c")) return R(lines.length + "\n");
  return R(lines.map(([l, i]) => (f.has("n") ? i + ":" : "") + l).join("\n") + (lines.length ? "\n" : ""), r.err, lines.length ? 0 : 1);
});
def("wc", (x, a, s) => { const r = filesOrStdin(x, a.filter((v) => !v.startsWith("-")), s, "wc"); const l = (r.text.match(/\n/g) || []).length; return R(a.includes("-l") ? l + "\n" : `${l} ${r.text.split(/\s+/).filter(Boolean).length} ${r.text.length}\n`); });
def("sort", (x, a, s) => { const r = filesOrStdin(x, a.filter((v) => !v.startsWith("-")), s, "sort"); let l = r.text.replace(/\n$/, "").split("\n"); if (a.includes("-h") || a.includes("-n")) l.sort((p, q) => parseSz(p) - parseSz(q)); else l.sort(); if (a.includes("-r")) l.reverse(); return R(l.join("\n") + "\n"); });
const parseSz = (l) => { const mm = l.trim().match(/^([\d.]+)([KMGT]?)/); if (!mm) return 0; return +mm[1] * { "": 1, K: 1e3, M: 1e6, G: 1e9, T: 1e12 }[mm[2]]; };
def("uniq", (x, a, s) => R([...new Set((s || "").split("\n"))].join("\n")));
def("tee", (x, a, s) => { const app = a.includes("-a"); for (const f of a.filter((v) => !v.startsWith("-"))) { const r = redirect(x, { o: s || "", c: 0 }, f, app); if (r.e) return { o: s, e: r.e.replace("-bash", "tee"), c: 1 }; } return R(s || ""); });
def("clear", () => ({ o: "", clear: true, c: 0 }));
def("history", (x) => R(x.m.history.map((h, i) => String(i + 1).padStart(5) + "  " + h).join("\n") + "\n"));
def("whoami", (x) => R(x.user + "\n"));
def("id", (x, a) => { const u = a[0] || x.user; const usr = x.m.users[u]; if (!usr) return E(`id: '${u}': そのようなユーザーは存在しません`); return R(`uid=${usr.uid}(${u}) gid=${usr.gid}(${u === "root" ? "root" : u}) groups=${usr.groups.map((g) => `${x.m.groups[g]}(${g})`).join(",")}\n`); });
def("groups", (x, a) => { const u = a[0] || x.user; return R((x.m.users[u] ? x.m.users[u].groups.join(" ") : "") + "\n"); });
def("date", (x, a) => { if (a[0] === "+%F") return R(new Date().toISOString().slice(0, 10) + "\n"); return R(new Date().toLocaleString("ja-JP", { timeZone: tzName(x.m.tz) }) + " " + tzAbbr(x.m.tz) + "\n"); });
const tzName = (t) => { try { new Intl.DateTimeFormat("en", { timeZone: t }); return t; } catch { return "UTC"; } };
const tzAbbr = (t) => (t === "Asia/Tokyo" ? "JST" : t === "UTC" ? "UTC" : t === "America/New_York" ? "EST" : "");
def("uname", (x, a) => R(a.includes("-r") ? "5.14.0-427.13.1.el9_4.x86_64\n" : a.includes("-a") ? `Linux ${x.m.hostname} 5.14.0-427.13.1.el9_4.x86_64 #1 SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux\n` : "Linux\n"));
def("uptime", (x) => R(` ${new Date().toTimeString().slice(0, 8)} up ${Math.max(1, Math.round((Date.now() - x.m.uptimeBase) / 60000))} min,  1 user,  load average: 0.02, 0.05, 0.01\n`));
def("free", (x) => { const vm = x.m.kind === "vm"; return R(`               total        used        free      shared  buff/cache   available\nMem:           ${vm ? "3.6Gi" : " 62Gi"}       ${vm ? "512Mi" : "1.4Gi"}       ${vm ? "2.8Gi" : " 58Gi"}       8.0Mi       ${vm ? "390Mi" : "2.6Gi"}       ${vm ? "3.1Gi" : " 61Gi"}\nSwap:          ${vm ? "2.0Gi" : "8.0Gi"}          0B       ${vm ? "2.0Gi" : "8.0Gi"}\n`); });
def("lscpu", (x) => R(`Architecture:            x86_64\nCPU(s):                  ${x.m.kind === "vm" ? 2 : 32}\nModel name:              Intel(R) Xeon(R) Gold 6430\nThread(s) per core:      ${x.m.kind === "vm" ? 1 : 2}\nCore(s) per socket:      ${x.m.kind === "vm" ? 2 : 16}\nSocket(s):               1\n` + (x.m.kind === "vm" ? "Hypervisor vendor:       VMware\nVirtualization type:     full\n" : "Virtualization:          VT-x\nNUMA node(s):            1\n")));
def("systemd-detect-virt", (x) => R(x.m.kind === "vm" ? "vmware\n" : "none\n", "", x.m.kind === "vm" ? 0 : 1));
def("help", () => R(HELP));
def("man", (x, a) => R(`man: 演習環境ではマニュアルは省略しています。「${a[0] || ""} --help」の代わりに、右のヒントや help を見てください\n`));
def("sleep", () => R());
def("logger", (x, a) => { log(x.m, x.user, a.filter((v) => !v.startsWith("-")).join(" ")); return R(); });
def("exit logout", (x) => {
  const m = x.m;
  if (m.emergency) return CMD.systemctl({ ...x, user: "root" }, ["default"]);
  if (m.userStack.length) { const prev = m.userStack.pop(); m.user = prev.user; m.cwd = prev.cwd; return R("logout\n"); }
  return R("（演習環境ではここがコンソールです。ログアウトしても同じ画面に戻ります）\n");
});

// ---------- ユーザー ----------
def("useradd adduser", (x, a) => {
  const nr = needRoot(x, "useradd"); if (nr) return nr;
  const { pos } = flags(a.filter((v, i) => !(a[i - 1] === "-G" || a[i - 1] === "-m"))); const name = pos[pos.length - 1];
  if (!name) return E("使用法: useradd [オプション] LOGIN");
  if (!/^[a-z_][a-z0-9_-]*$/.test(name)) return E(`useradd: '${name}' は無効なユーザー名です`);
  if (x.m.users[name]) return E(`useradd: ユーザー '${name}' はすでに存在します`, 9);
  addUser(x.m, name, {});
  const gi = a.indexOf("-G"); if (gi >= 0) for (const g of (a[gi + 1] || "").split(",")) if (x.m.groups[g] != null) x.m.users[name].groups.push(g);
  log(x.m, "useradd", `new user: name=${name}, UID=${x.m.users[name].uid}, GID=${x.m.users[name].uid}, home=/home/${name}, shell=/bin/bash`);
  return R();
});
def("userdel", (x, a) => { const nr = needRoot(x, "userdel"); if (nr) return nr; const n = a.filter((v) => !v.startsWith("-"))[0]; if (!x.m.users[n] || n === "root") return E(`userdel: ユーザー '${n}' は存在しません`); delete x.m.users[n]; delete x.m.groups[n]; if (a.includes("-r")) for (const k of Object.keys(x.m.fs)) if (k === "/home/" + n || k.startsWith("/home/" + n + "/")) delete x.m.fs[k]; return R(); });
def("usermod", (x, a) => {
  const nr = needRoot(x, "usermod"); if (nr) return nr;
  const u = a[a.length - 1]; const m = x.m; if (!m.users[u]) return E(`usermod: ユーザー '${u}' は存在しません`);
  const gi = a.findIndex((v) => v === "-G" || v === "-aG");
  if (gi < 0) return E("usermod: 例）usermod -aG wheel ユーザー名");
  const append = a.includes("-a") || a[gi] === "-aG";
  const gs = (a[gi + 1] || "").split(",");
  for (const g of gs) if (m.groups[g] == null) return E(`usermod: グループ '${g}' は存在しません`);
  m.users[u].groups = append ? [...new Set([...m.users[u].groups, ...gs])] : [u, ...gs];
  if (!append) return R("", "（注意）-a を付けなかったので、指定したグループ以外の補助グループは外れました\n", 0);
  return R();
});
def("groupadd", (x, a) => { const nr = needRoot(x, "groupadd"); if (nr) return nr; x.m.groups[a[0]] = 1000 + Object.keys(x.m.groups).length; return R(); });
def("passwd", (x, a) => {
  const u = a.filter((v) => !v.startsWith("-"))[0] || x.user;
  if (u !== x.user && !isRoot(x)) return E("passwd: 他のユーザーのパスワードは root だけが変更できます");
  if (!x.m.users[u]) return E(`passwd: ユーザー '${u}' は存在しません`);
  return { o: `ユーザー ${u} のパスワードを変更。\n`, c: 0, prompt: { text: "新しいパスワード:", secret: true, fn: (p1) => (p1.length < 8 ? { o: "", e: "不正なパスワード: このパスワードは 8 文字未満です\n（演習環境では 8 文字以上にしてください）\n", c: 1 } : { o: "", c: 0, prompt: { text: "新しいパスワードを再入力してください:", secret: true, fn: (p2) => { if (p1 !== p2) return E("passwd: パスワードが一致しません。\n"); x.m.users[u].pw = true; x.m.users[u].pwv = p1; return R("passwd: すべての認証トークンが正しく更新できました。\n"); } } }) } };
});
def("su", (x, a) => {
  const m = x.m; const u = a.filter((v) => v !== "-" && v !== "-l")[0] || "root";
  if (!m.users[u]) return E(`su: ユーザー ${u} が存在しません`);
  const go = () => { m.userStack.push({ user: m.user, cwd: m.cwd }); m.user = u; m.track.su = (m.track.su || []).concat(u); if (a.includes("-") || a.includes("-l")) m.cwd = home(m, u); return R(); };
  if (isRoot(x)) return go();
  return { o: "", c: 0, prompt: { text: "パスワード:", secret: true, fn: (p) => (m.users[u].pw && (!m.users[u].pwv || m.users[u].pwv === p) ? go() : E("su: 認証失敗")) } };
});

// ---------- ホスト名・時刻 ----------
def("hostname", (x, a) => { if (a[0] && !a[0].startsWith("-")) { const nr = needRoot(x, "hostname"); if (nr) return nr; x.m.hostname = a[0]; return R(); } return R(x.m.hostname + "\n"); });
def("hostnamectl", (x, a) => {
  const m = x.m;
  if (a[0] === "set-hostname" || a[0] === "hostname" && a[1]) {
    const nr = needRoot(x, "hostnamectl"); if (nr) return nr;
    const n = a[1]; if (!n) return E("hostnamectl: ホスト名を指定してください");
    if (!/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(n)) return E(`Could not set static hostname: Invalid static hostname '${n}'`);
    m.hostname = n; wfile(m, "/etc/hostname", n + "\n"); log(m, "systemd-hostnamed", `Hostname set to <${n}> (static)`); return R();
  }
  return R(` Static hostname: ${(readF(m, "/etc/hostname") || "").trim()}\n       Icon name: ${m.kind === "vm" ? "computer-vm" : "computer-server"}\n         Chassis: ${m.kind === "vm" ? "vm 🖴" : "server 🖳"}\n      Machine ID: ${hex(32)}\n Operating System: Red Hat Enterprise Linux 9.4 (Plow)\n          Kernel: Linux 5.14.0-427.13.1.el9_4.x86_64\n    Architecture: x86-64\n` + (m.kind === "vm" ? "  Virtualization: vmware\n" : ""));
});
def("timedatectl", (x, a) => {
  const m = x.m;
  if (a[0] === "set-timezone") { const nr = needRoot(x, "timedatectl"); if (nr) return nr; if (!TZS.includes(a[1])) return E(`Failed to set time zone: Invalid or not installed time zone '${a[1] || ""}'`); m.tz = a[1]; return R(); }
  if (a[0] === "list-timezones") return R(TZS.join("\n") + "\n");
  if (a[0] === "set-ntp") { const nr = needRoot(x, "timedatectl"); if (nr) return nr; if (a[1] === "true" || a[1] === "yes") { m.svc.chronyd.enabled = true; svcStart(m, "chronyd"); } return R(); }
  const syn = chronySynced(m);
  return R(`               Local time: ${new Date().toLocaleString("ja-JP", { timeZone: tzName(m.tz) })} ${tzAbbr(m.tz)}\n           Universal time: ${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC\n                Time zone: ${m.tz} (${tzAbbr(m.tz) || "?"}, ${m.tz === "Asia/Tokyo" ? "+0900" : m.tz === "UTC" ? "+0000" : "-0500"})\nSystem clock synchronized: ${syn ? "yes" : "no"}\n              NTP service: ${SVCactive(m, "chronyd") ? "active" : "inactive"}\n          RTC in local TZ: no\n`);
});
const TZS = ["America/Los_Angeles", "America/New_York", "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "UTC"];
function chronyServers(m) { const c = m.chronyCfg || ""; return c.split("\n").map((l) => l.trim()).filter((l) => /^(server|pool)\s+/.test(l)).map((l) => { const f = l.split(/\s+/); return { kind: f[0], host: f[1] }; }); }
function chronySynced(m) { if (!SVCactive(m, "chronyd")) return false; return chronyServers(m).some((s) => { const ip = resolve(m, s.host); return ip && LAB.infra[ip] && LAB.infra[ip].ntp && reach(m, ip).ok; }); }
def("chronyc", (x, a) => {
  const m = x.m; if (!SVCactive(m, "chronyd")) return E("506 Cannot talk to daemon（chronyd が動いていません）");
  if (a[0] === "sources" || a[0] === "sources" + "") {
    const sv = chronyServers(m);
    let t = "MS Name/IP address         Stratum Poll Reach LastRx Last sample\n===============================================================================\n";
    let picked = false;
    for (const s of sv) {
      const ip = resolve(m, s.host);
      const ok = ip && LAB.infra[ip] && LAB.infra[ip].ntp && reach(m, ip).ok;
      if (s.kind === "pool" && !ok) { t += `^? ${s.host.padEnd(27)} 0   6     0     -     +0ns[   +0ns] +/-    0ns\n`; continue; }
      const mark = ok && !picked ? "^*" : ok ? "^+" : "^?"; if (ok) picked = true;
      t += `${mark} ${(validIp(s.host) ? s.host : s.host).padEnd(27)} ${ok ? 2 : 0}   6   ${ok ? 377 : 0}    ${ok ? 34 : "-"}   ${ok ? "-21us[  -35us] +/- 1203us" : "+0ns[   +0ns] +/-    0ns"}\n`;
    }
    if (!sv.length) t += "（同期先がありません。/etc/chrony.conf に server を書いて chronyd を再起動します）\n";
    else if (!picked) t += "（どの時刻源にも届いていません。同期先のアドレス、ネットワーク、chronyd の再起動を確認）\n";
    return R(t);
  }
  if (a[0] === "tracking") { const s = chronySynced(m); return R(`Reference ID    : ${s ? "C0A80A7B (192.168.10.123)" : "00000000 ()"}\nStratum         : ${s ? 3 : 0}\nSystem time     : 0.000021 seconds fast of NTP time\nLeap status     : ${s ? "Normal" : "Not synchronised"}\n`); }
  if (a[0] === "makestep") return R("200 OK\n");
  return E("使用法: chronyc sources | tracking");
});

// ---------- サービス ----------
function svcStart(m, n, quiet) {
  const s = m.svc[n]; if (!s) return "見つかりません";
  if (!svcInstalled(m, n)) return `Unit ${n}.service not found.`;
  if (n === "sshd") { const er = sshdCheck(m); if (er) { s.active = false; s.failed = true; log(m, "sshd", er, "err", "sshd"); log(m, "systemd", "sshd.service: Failed with result 'exit-code'.", "err", "sshd"); return "Job for sshd.service failed because the control process exited with error code.\nSee \"systemctl status sshd.service\" and \"journalctl -xeu sshd.service\" for details."; } m.sshdCfg = sshdEffective(m); }
  if (n === "chronyd") m.chronyCfg = readF(m, "/etc/chrony.conf") || "";
  if (n === "httpd" && SVCactive(m, "nginx")) { s.active = false; s.failed = true; log(m, "httpd", "(98)Address already in use: AH00072: make_sock: could not bind to address [::]:80", "err", "httpd"); return "Job for httpd.service failed because the control process exited with error code."; }
  if (n === "httpd") { const er = httpdCheck(m); if (er) { s.active = false; s.failed = true; log(m, "httpd", er, "err", "httpd"); return "Job for httpd.service failed because the control process exited with error code.\nSee \"systemctl status httpd.service\" and \"journalctl -xeu httpd.service\" for details."; } }
  if (n === "mariadb" && !m.mysql) initMysql(m);
  if (n === "appd") { /* 業務アプリ（T-2） */ }
  s.active = true; s.failed = false; s.since = new Date().toTimeString().slice(0, 8); s.pid = 1000 + Math.floor(rnd() * 8000);
  log(m, "systemd", `Started ${SVC[n] ? SVC[n].desc : n}.`, "info", n);
  return null;
}
function svcStop(m, n) { const s = m.svc[n]; if (s && s.active) { s.active = false; log(m, "systemd", `Stopped ${SVC[n] ? SVC[n].desc : n}.`, "info", n); } m.held = m.held.filter((h) => h.proc !== n); }
function ensureSvcEntry(m, n) { if (!m.svc[n] && SVC[n] && svcInstalled(m, n)) m.svc[n] = { enabled: false, active: false }; return m.svc[n]; }
def("systemctl", (x, a) => {
  const m = x.m; const { pos, f } = flags(a); const sub = pos[0]; const units = pos.slice(1).map((u) => u.replace(/\.service$/, ""));
  const ro = ["status", "is-active", "is-enabled", "list-units", "list-unit-files", "cat", "show", undefined];
  if (!ro.includes(sub)) { const nr = needRoot(x, "systemctl"); if (nr) return nr.e.includes("root") ? E(`==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ====\n'${sub}' には認証が必要です（sudo を付けてください）`) : nr; }
  const unknown = (u) => E(`Failed to ${sub} ${u}.service: Unit ${u}.service not found.`, 5);
  if (sub === "daemon-reload") { m.track.daemonReload = m.boot; m.fstabRef = readF(m, "/etc/fstab") || ""; return R(); }
  if (sub === "default") { if (!m.emergency) return R(); const errs = (() => { m.mounts = []; return doMountAll(m); })(); if (errs.length) return E(errs.join("\n") + "\n（まだ /etc/fstab にエラーがあります）"); finishBoot(m); return R("（通常の起動を続行しました。マルチユーザーモードに入りました）\n"); }
  if (sub === "list-units" || sub === undefined) {
    const fl = f.has("failed") || a.includes("--failed");
    const rows = Object.entries(m.svc).filter(([n, s]) => svcInstalled(m, n) && (fl ? s.failed : s.active || !f.has("state=running")));
    return R("  UNIT                     LOAD   ACTIVE SUB     DESCRIPTION\n" + rows.map(([n, s]) => `${s.failed ? "●" : " "} ${(n + ".service").padEnd(24)} loaded ${s.active ? "active  running" : s.failed ? "failed  failed " : "inactive dead  "} ${SVC[n] ? SVC[n].desc : n}`).join("\n") + `\n\n${rows.length} loaded units listed.\n`);
  }
  if (sub === "reboot") return CMD.reboot(x, []);
  if (sub === "poweroff") return CMD.poweroff(x, []);
  if (!units.length) return E(`Too few arguments.`);
  let out = "", err = "", code = 0;
  for (const u of units) {
    const s = ensureSvcEntry(m, u);
    if (!s || !svcInstalled(m, u)) { const r = unknown(u); err += r.e + "\n"; code = 5; continue; }
    if (sub === "start") { const e = s.active ? null : svcStart(m, u); if (e) { err += e + "\n"; code = 1; } }
    else if (sub === "stop") svcStop(m, u);
    else if (sub === "restart" || sub === "reload" || sub === "reload-or-restart") { svcStop(m, u); const e = svcStart(m, u); if (e) { err += e + "\n"; code = 1; } }
    else if (sub === "enable" || sub === "disable") {
      const was = s.enabled; s.enabled = sub === "enable";
      if (sub === "enable" && !was) out += `Created symlink /etc/systemd/system/multi-user.target.wants/${u}.service → /usr/lib/systemd/system/${u}.service.\n`;
      if (sub === "disable" && was) out += `Removed "/etc/systemd/system/multi-user.target.wants/${u}.service".\n`;
      if (a.includes("--now")) { if (sub === "enable" && !s.active) { const e = svcStart(m, u); if (e) { err += e + "\n"; code = 1; } } if (sub === "disable") svcStop(m, u); }
    }
    else if (sub === "is-active") { out += (s.active ? "active" : s.failed ? "failed" : "inactive") + "\n"; if (!s.active) code = 3; }
    else if (sub === "is-enabled") { out += (s.enabled ? "enabled" : "disabled") + "\n"; if (!s.enabled) code = 1; }
    else if (sub === "status") {
      const d = SVC[u] ? SVC[u].desc : u;
      out += `${s.active ? "●" : s.failed ? "×" : "○"} ${u}.service - ${d}\n     Loaded: loaded (/usr/lib/systemd/system/${u}.service; ${s.enabled ? "enabled" : "disabled"}; preset: disabled)\n     Active: ${s.active ? `active (running) since ${new Date().toLocaleDateString("sv-SE")} ${s.since}` : s.failed ? "failed (Result: exit-code)" : "inactive (dead)"}\n` + (s.active && SVC[u] && SVC[u].proc ? `   Main PID: ${s.pid} (${u})\n     CGroup: /system.slice/${u}.service\n             └─${s.pid} ${SVC[u].proc}\n` : "") + "\n" + m.logs.filter((l) => l.unit === u).slice(-4).map((l) => `${l.ts} ${m.hostname} ${l.proc}[${l.proc === "systemd" ? 1 : s.pid || 1}]: ${l.msg}`).join("\n") + "\n";
      if (!s.active) code = 3;
    }
    else return E(`Unknown command verb '${sub}'.`);
  }
  return R(out, err, code);
});
def("service", (x, a) => CMD.systemctl(x, [a[1], a[0]]));
def("journalctl", (x, a) => {
  const m = x.m; let L = m.logs.slice();
  const ui = a.indexOf("-u"); if (ui >= 0) { const u = (a[ui + 1] || "").replace(/\.service$/, ""); L = L.filter((l) => l.unit === u || l.proc === u); }
  const xu = a.find((v) => /^-xeu$|^-eu$/.test(v)); if (xu) { const u = (a[a.indexOf(xu) + 1] || "").replace(/\.service$/, ""); L = L.filter((l) => l.unit === u || l.proc === u); }
  if (a.includes("-b")) L = L.filter((l) => l.boot === m.boot);
  const pi = a.indexOf("-p"); if (pi >= 0 && /err|3/.test(a[pi + 1] || "")) L = L.filter((l) => l.lvl === "err");
  if (a.includes("-e") || a.some((v) => /^-x?e/.test(v)) || a.includes("-n")) L = L.slice(-15);
  return R(L.length ? L.map((l) => `${l.ts} ${m.hostname} ${l.proc}: ${l.msg}`).join("\n") + "\n" : "-- No entries --\n");
});
DYN["/var/log/messages"] = (m) => m.logs.filter((l) => !["sshd-auth", "sudo"].includes(l.proc)).map((l) => `${l.ts} ${m.hostname} ${l.proc}: ${l.msg}`).join("\n") + "\n";
DYN["/var/log/secure"] = (m) => m.logs.filter((l) => ["sshd-auth", "sudo", "su", "useradd", "passwd"].includes(l.proc)).map((l) => `${l.ts} ${m.hostname} ${l.proc}: ${l.msg}`).join("\n") + "\n";
def("ps", (x, a) => {
  const m = x.m; let t = "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nroot           1  0.0  0.1 172324 16120 ?        Ss   08:00   0:01 /usr/lib/systemd/systemd --switched-root --system\n";
  for (const [n, s] of Object.entries(m.svc)) if (s.active && SVC[n] && SVC[n].proc) t += `${(SVC[n].user || "root").padEnd(8)} ${String(s.pid).padStart(7)}  0.0  0.2  23456  9876 ?        Ss   ${s.since.slice(0, 5)}   0:00 ${SVC[n].proc}\n`;
  t += `${m.user.padEnd(8)}    ${3000 + m.history.length}  0.0  0.0   7316  3456 pts/0    R+   08:20   0:00 ps ${a.join(" ")}\n`;
  return R(t);
});
def("top", (x) => R(`top - ${new Date().toTimeString().slice(0, 8)} up 12 min,  1 user,  load average: 0.03, 0.05, 0.01\nTasks: 142 total,   1 running, 141 sleeping,   0 stopped,   0 zombie\n%Cpu(s):  1.2 us,  0.6 sy,  0.0 ni, ${x.m.kind === "vm" && false ? "70.0 id,  0.0 wa,  0.0 hi,  0.0 si, 28.2 st" : "98.1 id,  0.0 wa,  0.0 hi,  0.1 si,  0.0 st"}\nMiB Mem :  ${x.m.kind === "vm" ? "3735.6" : "64001.2"} total\n（演習環境では1回分のスナップショットを表示しました）\n`));
def("reboot shutdown", (x, a) => {
  const nr = needRoot(x, "reboot"); if (nr) return nr;
  if (CMD.shutdown === CMD.reboot && a.includes("-h")) return CMD.poweroff(x, a);
  return { o: "", c: 0, reboot: true };
});
def("poweroff halt", (x) => { const nr = needRoot(x, "poweroff"); if (nr) return nr; return { o: "", c: 0, power: "off" }; });

// ---------- パッケージ ----------
function varFull(m) { const mp = mountOf(m, "/var/cache/dnf"); const mo = m.mounts.find((q) => q.mnt === mp); if (!mo) return false; return mountUsage(m, mp) >= m.fsys[mo.dev].size * 0.99; }
function repoReachable(m) { const ip = resolve(m, "cdn.redhat.com"); if (ip === null) return "Curl error (6): Couldn't resolve host name for https://cdn.redhat.com/content/dist/rhel9/9/x86_64/baseos/os/repodata/repomd.xml（DNS が設定されていないか届きません）"; const g = defaultGw(m); if (!g || !l2If(m, g.gw)) return "Curl error (7): Couldn't connect to server（デフォルトゲートウェイに届きません）"; return null; }
def("dnf yum", (x, a) => {
  const m = x.m; const { pos, f } = flags(a); const sub = pos[0]; const names = pos.slice(1);
  const write = ["install", "remove", "erase", "update", "upgrade", "reinstall"].includes(sub);
  if (write) { const nr = needRoot(x, "dnf"); if (nr) return E("このコマンドを実行するには、スーパーユーザー特権が必要です（sudo を付けてください）"); }
  if (sub === "install" || sub === "reinstall") {
    if (!names.length) return E("エラー: 引数が必要です");
    if (varFull(m)) return E("エラー: ディスク容量が不足しています: /var/cache/dnf\n（/var の空きがありません。df -h で確認します）");
    const er = repoReachable(m); if (er) return E(`Red Hat Enterprise Linux 9 for x86_64 - BaseOS (RPMs)\nErrors during downloading metadata for repository 'rhel-9-for-x86_64-baseos-rpms':\n  - ${er}\nエラー: repo 'baseos' のメタデータのダウンロードに失敗しました`);
    const miss = names.filter((n) => !PKG[n] && !(n.startsWith("@")));
    if (miss.length) return E(`一致した引数がありません: ${miss.join(" ")}\nエラー: 一致するものが見つかりません: ${miss.join(" ")}` + (miss.includes("zabbix-agent2") ? "\n（Zabbix は公式リポジトリの追加が必要です。演習環境では扱いません）" : ""));
    const already = names.filter((n) => m.pkgs.includes(n)); const todo = names.filter((n) => !m.pkgs.includes(n));
    const deps = { "mariadb-server": ["mariadb"], php: ["php-cli", "php-common"] };
    let t = "メタデータの期限切れの最終確認: 0:01:23 前の 2026年11月28日 08時19分00秒 に実施しました。\n";
    if (!todo.length) return R(t + already.map((n) => `パッケージ ${n}-${PKG[n]}.x86_64 は既にインストールされています。`).join("\n") + "\n依存関係が解決しました。\n行うべきことはありません。\n完了しました!\n");
    t += "依存関係が解決しました。\n================================================================================\n パッケージ              Arch        バージョン               リポジトリ        サイズ\n================================================================================\nインストール:\n" + todo.map((n) => ` ${n.padEnd(23)} x86_64      ${PKG[n].padEnd(24)} rhel-9-appstream   1.4 M`).join("\n") + "\n\nトランザクションの概要\n================================================================================\nインストール  " + todo.length + " パッケージ\n\n";
    if (!f.has("y") && !a.includes("-y")) t += "これでよろしいですか? [y/N]: y（演習環境では自動で y にしました。本番では -y を付けるか y を入力）\n";
    t += "パッケージのダウンロード:\nトランザクションの確認を実行中\nトランザクションを実行中\n" + todo.map((n) => `  インストール中      : ${n}-${PKG[n]}.x86_64`).join("\n") + "\n\nインストール済み:\n  " + todo.map((n) => `${n}-${PKG[n]}.x86_64`).join("  ") + "\n\n完了しました!\n";
    for (const n of todo) { m.pkgs.push(n); for (const d of deps[n] || []) if (PKG[d] && !m.pkgs.includes(d)) m.pkgs.push(d); onInstall(m, n); }
    log(m, "dnf", `Installed: ${todo.join(", ")}`);
    return R(t);
  }
  if (sub === "remove" || sub === "erase") { const rm = names.filter((n) => m.pkgs.includes(n)); if (!rm.length) return R("引数に一致するパッケージはありません\n行うべきことはありません。\n"); for (const n of rm) { m.pkgs = m.pkgs.filter((p) => p !== n); for (const [s, d] of Object.entries(SVC)) if (d.pkg === n && m.svc[s]) { svcStop(m, s); delete m.svc[s]; } } return R("削除済み:\n  " + rm.join("  ") + "\n\n完了しました!\n"); }
  if (sub === "update" || sub === "upgrade") { const er = repoReachable(m); if (er) return E(`Errors during downloading metadata for repository 'baseos':\n  - ${er}`); if (m.updated) return R("依存関係が解決しました。\n行うべきことはありません。\n完了しました!\n"); m.updated = true; m.track.updated = true; log(m, "dnf", "Upgraded: kernel openssl-libs systemd ..."); return R("依存関係が解決しました。\n================================================================================\nアップグレード:\n kernel                  x86_64   5.14.0-503.14.1.el9_5   baseos   2.0 M\n openssl-libs            x86_64   1:3.2.2-6.el9_5         baseos   2.2 M\n systemd                 x86_64   252-46.el9_5            baseos   4.2 M\n  ……ほか 38 パッケージ\n\nトランザクションの概要\n================================================================================\nアップグレード  41 パッケージ\n\n完了しました!\n（kernel が更新されたので、新しいカーネルは再起動後に有効になります）\n"); }
  if (sub === "list") { const inst = m.pkgs.slice().sort(); return R("インストール済みパッケージ\n" + inst.filter((n) => !names.length || names.some((q) => n.includes(q.replace("*", "")))).map((n) => `${(n + ".x86_64").padEnd(36)} ${(PKG[n] || "-").padEnd(24)} @${BASE_PKGS.includes(n) ? "anaconda" : "appstream"}`).join("\n") + "\n"); }
  if (sub === "search") { const q = names[0] || ""; return R(Object.keys(PKG).filter((n) => n.includes(q)).map((n) => `${n}.x86_64 : ${n}`).join("\n") + "\n"); }
  if (sub === "info") { const n = names[0]; if (!PKG[n]) return E("エラー: 表示するための一致したパッケージはありません"); return R(`名前         : ${n}\nバージョン   : ${PKG[n].split("-")[0]}\nリリース     : ${PKG[n].split("-")[1]}\nリポジトリー : ${m.pkgs.includes(n) ? "@System" : "appstream"}\n`); }
  if (sub === "repolist") return R("repo id                                    repo の名前\nrhel-9-for-x86_64-appstream-rpms           Red Hat Enterprise Linux 9 for x86_64 - AppStream (RPMs)\nrhel-9-for-x86_64-baseos-rpms              Red Hat Enterprise Linux 9 for x86_64 - BaseOS (RPMs)\n");
  if (sub === "clean") return R("25 ファイルが削除されました\n");
  if (sub === "history") return R("ID     | コマンドライン           | 日時             | 操作           | 変更\n" + m.logs.filter((l) => l.proc === "dnf").map((l, i) => `${String(i + 1).padEnd(6)} | ${l.msg.slice(0, 24).padEnd(24)} | 2026-11-28 08:20 | Install        |    1`).join("\n") + "\n");
  return E("使用法: dnf install|remove|update|list|search|info|repolist パッケージ名");
});
def("rpm", (x, a) => { const m = x.m; if (a[0] === "-qa") return R(m.pkgs.map((n) => `${n}-${PKG[n] || "1.0-1.el9"}.x86_64`).join("\n") + "\n"); if (a[0] === "-q") return R(a.slice(1).map((n) => (m.pkgs.includes(n) ? `${n}-${PKG[n]}.x86_64` : `パッケージ ${n} はインストールされていません。`)).join("\n") + "\n", "", a.slice(1).every((n) => m.pkgs.includes(n)) ? 0 : 1); return E("使用法: rpm -q パッケージ名 / rpm -qa"); });
def("needs-restarting", (x) => (x.m.pkgs.includes("dnf-utils") ? R(x.m.updated ? "Core libraries or services have been updated since boot-up:\n  * kernel\n\nReboot is required to fully utilize these updates.\n" : "No core libraries or services have been updated since boot-up.\n") : E("-bash: needs-restarting: コマンドが見つかりません（dnf install dnf-utils）", 127)));
function onInstall(m, n) {
  if (n === "httpd") {
    ensureSvcEntry(m, "httpd");
    wfile(m, "/etc/httpd/conf/httpd.conf", 'ServerRoot "/etc/httpd"\n\nListen 80\n\nInclude conf.modules.d/*.conf\n\nUser apache\nGroup apache\n\nServerAdmin root@localhost\n\n<Directory />\n    AllowOverride none\n    Require all denied\n</Directory>\n\nDocumentRoot "/var/www/html"\n\n<Directory "/var/www/html">\n    Options Indexes FollowSymLinks\n    AllowOverride None\n    Require all granted\n</Directory>\n\n<IfModule dir_module>\n    DirectoryIndex index.html\n</IfModule>\n\nErrorLog "logs/error_log"\nLogLevel warn\n\nIncludeOptional conf.d/*.conf\n');
    mkdirp(m, "/etc/httpd/conf.d"); mkdirp(m, "/etc/httpd/conf.modules.d"); mkdirp(m, "/var/www/html"); mkdirp(m, "/var/www/cgi-bin"); mkdirp(m, "/var/log/httpd");
    wfile(m, "/etc/httpd/conf.d/welcome.conf", "# This configuration file enables the default \"Welcome\" page if there\n# is no default index page present for the root URL.\n<LocationMatch \"^/+$\">\n    Options -Indexes\n    ErrorDocument 403 /.noindex.html\n</LocationMatch>\n");
    m.groups.apache = 48;
  }
  if (n === "mod_ssl") wfile(m, "/etc/httpd/conf.d/ssl.conf", "Listen 443 https\nSSLEngine on\nSSLCertificateFile /etc/pki/tls/certs/localhost.crt\nSSLCertificateKeyFile /etc/pki/tls/private/localhost.key\n");
  if (n === "nginx") { ensureSvcEntry(m, "nginx"); wfile(m, "/etc/nginx/nginx.conf", "user nginx;\nworker_processes auto;\nevents { worker_connections 1024; }\nhttp {\n    server {\n        listen       80;\n        root         /usr/share/nginx/html;\n    }\n}\n"); wfile(m, "/usr/share/nginx/html/index.html", "<h1>Welcome to nginx on Red Hat Enterprise Linux!</h1>\n"); }
  if (n === "mariadb-server") { ensureSvcEntry(m, "mariadb"); wfile(m, "/etc/my.cnf", "#\n# This group is read both by the client and the server\n# use it for options that affect everything\n#\n[client-server]\n\n#\n# include all files from the config directory\n#\n!includedir /etc/my.cnf.d\n"); wfile(m, "/etc/my.cnf.d/mariadb-server.cnf", "[server]\n\n[mysqld]\ndatadir=/var/lib/mysql\nsocket=/var/lib/mysql/mysql.sock\nlog-error=/var/log/mariadb/mariadb.log\npid-file=/run/mariadb/mariadb.pid\n\n[galera]\n\n[embedded]\n\n[mariadb]\n\n[mariadb-10.5]\n"); mkdirp(m, "/var/lib/mysql", "mysql"); mkdirp(m, "/var/log/mariadb", "mysql"); m.groups.mysql = 27; }
  if (n === "keepalived") { ensureSvcEntry(m, "keepalived"); wfile(m, "/etc/keepalived/keepalived.conf", "! Configuration File for keepalived\n\nglobal_defs {\n   router_id LVS_DEVEL\n}\n"); }
  if (n === "policycoreutils-python-utils") {}
}
function httpdCheck(m) {
  const c = readF(m, "/etc/httpd/conf/httpd.conf") || "";
  const known = /^(ServerRoot|Listen|Include|IncludeOptional|User|Group|ServerAdmin|ServerName|DocumentRoot|DirectoryIndex|ErrorLog|LogLevel|LogFormat|CustomLog|AddDefaultCharset|EnableSendfile|Options|AllowOverride|Require|TypesConfig|AddType|AddOutputFilter|MIMEMagicFile|Alias|ScriptAlias|Header|KeepAlive|Timeout|<.*|#.*|)$/;
  const lines = c.split("\n");
  for (let i = 0; i < lines.length; i++) { const w = lines[i].trim().split(/\s+/)[0]; if (!known.test(w)) return `AH00526: Syntax error on line ${i + 1} of /etc/httpd/conf/httpd.conf:\nInvalid command '${w}', perhaps misspelled or defined by a module not included in the server configuration`; }
  return null;
}
def("apachectl httpd", (x, a) => { if (!x.m.pkgs.includes("httpd")) return E("-bash: apachectl: コマンドが見つかりません", 127); if (a[0] === "configtest" || a[0] === "-t") { const e = httpdCheck(x.m); return e ? E(e) : R("", "Syntax OK\n", 0); } if (a[0] === "-v") return R("Server version: Apache/2.4.57 (Red Hat Enterprise Linux)\n"); return E("使用法: apachectl configtest"); });

// ---------- SSH ----------
function sshdFiles(m) { const inc = Object.keys(m.fs).filter((k) => parentOf(k) === "/etc/ssh/sshd_config.d" && k.endsWith(".conf")).sort(); return [...inc, "/etc/ssh/sshd_config"]; }
function sshdEffective(m) { const cfg = {}; for (const f of sshdFiles(m)) for (const l of (readF(m, f) || "").split("\n")) { const t = l.trim(); if (!t || t.startsWith("#")) continue; const [k, ...v] = t.split(/\s+/); const kl = k.toLowerCase(); if (kl === "include") continue; if (!(kl in cfg)) cfg[kl] = v.join(" "); } return cfg; }
function sshdCheck(m) {
  for (const f of sshdFiles(m)) { const lines = (readF(m, f) || "").split("\n"); for (let i = 0; i < lines.length; i++) { const t = lines[i].trim(); if (!t || t.startsWith("#")) continue; const [k, v] = t.split(/\s+/); if (!SSHD_KEYS.includes(k.toLowerCase())) return `${f}: line ${i + 1}: Bad configuration option: ${k}\n${f}: terminating, 1 bad configuration options`; if (k.toLowerCase() === "permitrootlogin" && !["yes", "no", "prohibit-password", "without-password", "forced-commands-only"].includes(v)) return `${f} line ${i + 1}: unsupported option "${v}".`; if (["passwordauthentication", "pubkeyauthentication"].includes(k.toLowerCase()) && !["yes", "no"].includes(v)) return `${f} line ${i + 1}: unsupported option "${v}".`; } }
  return null;
}
def("sshd", (x, a) => { if (a.includes("-t")) { const e = sshdCheck(x.m); if (e) return E(e, 255); x.m.track.sshdT = true; return R(); } if (a.includes("-T")) { const c = sshdEffective(x.m); return R(Object.entries({ permitrootlogin: "prohibit-password", passwordauthentication: "yes", pubkeyauthentication: "yes", port: "22", ...c }).map(([k, v]) => `${k} ${v}`).join("\n") + "\n"); } return E("使用法: sshd -t（設定の書式チェック） / sshd -T（有効な設定の表示）"); });
def("ssh-keygen", (x, a) => {
  const m = x.m; const u = x.user; const hd = home(m, u);
  const mk = () => { mkdirp(m, hd + "/.ssh", u); m.fs[hd + "/.ssh"].mode = "700"; const pub = `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI${hex(30)} ${u}@${m.hostname}`; wfile(m, hd + "/.ssh/id_ed25519", "-----BEGIN OPENSSH PRIVATE KEY-----\n（秘密鍵）\n-----END OPENSSH PRIVATE KEY-----\n", { mode: "600", u, g: u }); wfile(m, hd + "/.ssh/id_ed25519.pub", pub + "\n", { u, g: u }); return R(`Your identification has been saved in ${hd}/.ssh/id_ed25519\nYour public key has been saved in ${hd}/.ssh/id_ed25519.pub\nThe key fingerprint is:\nSHA256:${hex(43)} ${u}@${m.hostname}\n`); };
  if (a.includes("-N") || a.includes("-q")) return mk();
  return { o: "Generating public/private ed25519 key pair.\n", c: 0, prompt: { text: `Enter file in which to save the key (${hd}/.ssh/id_ed25519):`, fn: () => ({ o: "", c: 0, prompt: { text: "Enter passphrase (empty for no passphrase):", secret: true, fn: () => ({ o: "", c: 0, prompt: { text: "Enter same passphrase again:", secret: true, fn: () => mk() } }) } }) } };
});
function sshTarget(x, spec) { const at = spec.includes("@") ? spec.split("@") : [x.user, spec]; return { u: at[0], host: at[1] }; }
def("ssh-copy-id", (x, a) => {
  const m = x.m; const { u, host } = sshTarget(x, a.filter((v) => !v.startsWith("-"))[0] || "");
  const pub = readF(m, home(m, x.user) + "/.ssh/id_ed25519.pub"); if (!pub) return E("/usr/bin/ssh-copy-id: ERROR: 公開鍵がありません。先に ssh-keygen を実行してください");
  const c = tcpConnect(m, host, 22); if (!c.ok) return E(`ssh: connect to host ${host} port 22: ${c.e}`);
  const d = c.dst; if (!d.users[u]) return E(`Permission denied (publickey,gssapi-keyex,gssapi-with-mic).`);
  const cfg = d.sshdCfg || {}; if ((cfg.passwordauthentication || "yes") === "no") return E("Permission denied (publickey,gssapi-keyex,gssapi-with-mic).\n（相手がパスワード認証を禁止しているため鍵を送れません。先に鍵を登録してから PasswordAuthentication no にします）");
  if (u === "root" && (cfg.permitrootlogin || "prohibit-password") !== "yes") return E("Permission denied, please try again.");
  return { o: `/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s)\n`, c: 0, prompt: { text: `${u}@${host}'s password:`, secret: true, fn: (p) => { if (!d.users[u].pw) return E("Permission denied, please try again."); const hp = home(d, u) + "/.ssh"; mkdirp(d, hp, u); d.fs[hp].mode = "700"; wfile(d, hp + "/authorized_keys", (readF(d, hp + "/authorized_keys") || "") + pub, { mode: "600", u, g: u }); return R(`\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${u}@${host}'"\nand check to make sure that only the key(s) you wanted were added.\n`); } } };
});
def("ssh", (x, a) => {
  const m = x.m; const pos = a.filter((v) => !v.startsWith("-")); const { u, host } = sshTarget(x, pos[0] || "");
  if (!host) return E("usage: ssh [-p port] [user@]hostname");
  const c = tcpConnect(m, host, 22);
  if (!c.ok) return E(`ssh: connect to host ${host} port 22: ${c.e}`, 255);
  const d = c.dst; const cfg = d.sshdCfg || {};
  const prl = cfg.permitrootlogin || "prohibit-password"; const pwa = (cfg.passwordauthentication || "yes") !== "no";
  const hasKey = !!readF(m, home(m, x.user) + "/.ssh/id_ed25519.pub") && (readF(d, home(d, u) + "/.ssh/authorized_keys") || "").includes((readF(m, home(m, x.user) + "/.ssh/id_ed25519.pub") || "").trim());
  if (!d.users[u]) return E(`${u}@${host}: Permission denied (publickey,gssapi-keyex,gssapi-with-mic,password).`, 255);
  if (u === "root" && prl === "no") { d.track.rootDenied = true; m.track.rootDenied = true; log(d, "sshd-auth", `Failed password for root from ${c.sip} port 50122 ssh2`); return { o: "", e: "", c: 0, prompt: { text: `root@${host}'s password:`, secret: true, fn: () => { d.track.rootDenied = true; log(d, "sshd-auth", `ROOT LOGIN REFUSED FROM ${c.sip} port 50123`, "err"); return E(`Permission denied, please try again.\n（PermitRootLogin no のため root では入れません。これが期待どおりの結果です）`, 255); } } }; }
  if (hasKey && (u !== "root" || prl !== "no")) { log(d, "sshd-auth", `Accepted publickey for ${u} from ${c.sip} port 50124 ssh2`); m.track.sshKeyLogin = true; d.track.sshKeyLogin = true; return R(`Last login: ${new Date().toDateString()} from ${c.sip}\n[${u}@${d.hostname} ~]$ （${d.hostname} に鍵でログインできました。演習環境では接続確認のみで、元のマシンに戻ります）\n`); }
  if (!pwa) return E(`${u}@${host}: Permission denied (publickey,gssapi-keyex,gssapi-with-mic).`, 255);
  if (u === "root" && prl !== "yes") return { o: "", c: 0, prompt: { text: `root@${host}'s password:`, secret: true, fn: () => E("Permission denied, please try again.\n（既定の prohibit-password では root はパスワードで入れません）", 255) } };
  return { o: "", c: 0, prompt: { text: `${u}@${host}'s password:`, secret: true, fn: (p) => { if (!d.users[u].pw || (d.users[u].pwv && d.users[u].pwv !== p)) return E("Permission denied, please try again.", 255); log(d, "sshd-auth", `Accepted password for ${u} from ${c.sip} port 50125 ssh2`); return R(`Last login: ${new Date().toDateString()} from ${c.sip}\n[${u}@${d.hostname} ~]$ （${d.hostname} にログインできました。演習環境では接続確認のみで、元のマシンに戻ります）\n`); } } };
});
