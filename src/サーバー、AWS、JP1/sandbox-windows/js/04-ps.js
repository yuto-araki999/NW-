// ===== PowerShell のしくみ（字句の分解・パラメーター・パイプライン・表示・エラー） =====
const PS = {}, ALIAS = {};
function def(name, spec) { spec.name = name; PS[nk(name)] = spec; for (const a of spec.alias || []) ALIAS[nk(a)] = name; return spec; }
class PSErr extends Error { constructor(msg, o = {}) { super(msg); this.ps = true; Object.assign(this, o); } }
class NeedAns extends Error { constructor(p) { super("answer needed"); this.p = p; } }
const COMMON_SW = ["Confirm", "WhatIf", "Verbose", "Debug"], COMMON_P = ["ErrorAction", "WarningAction"];
const MOD_OK = {
  ad: (m) => !!m.feat["RSAT-AD-PowerShell"], adds: (m) => !!m.feat["AD-Domain-Services"], gp: (m) => !!m.feat.GPMC,
  dns: (m) => !!m.feat["RSAT-DNS-Server"], dhcp: (m) => !!m.feat["RSAT-DHCP"], srv: (m) => m.kind === "server", addst: (m) => !!m.feat["RSAT-ADDS"], wsb: (m) => !!m.feat["Windows-Server-Backup"],
};
const lookupCmd = (n) => { const c = ALIAS[nk(n)] || n; return PS[nk(c)] || PS[nk(c).replace(/\.exe$/, "")] || PS[nk(c).replace(/^.*\\/, "").replace(/\.exe$/, "")] || null; };
const cmdAvail = (m, spec) => !spec.mod || MOD_OK[spec.mod](m);

// ---- 文字列の分解 ----
function splitTop(src, ch) {
  const out = []; let cur = "", dep = 0, q = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { cur += c; if (c === q) q = ""; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if ("({[".includes(c)) dep++; else if (")}]".includes(c)) dep--;
    if (c === ch && dep === 0) { out.push(cur); cur = ""; continue; }
    cur += c;
  }
  out.push(cur); return out;
}
function balanced(s, i, open, close) {
  let dep = 0, q = "";
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === q) q = ""; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === open) dep++; else if (c === close) { dep--; if (dep === 0) return j; }
  }
  throw new PSErr("式またはステートメントのトークン ')' が終了していません。", { cat: "ParserError: (:) [], ParentContainsErrorRecordException", fq: "MissingEndParenthesisInExpression" });
}
function tokenize(s) {
  const T = []; let i = 0;
  const wordEnd = (j) => { while (j < s.length && !/[\s,|;(){}]/.test(s[j])) { if (s[j] === '"' || s[j] === "'") { const q = s[j]; j++; while (j < s.length && s[j] !== q) j++; } j++; } return j; };
  const readProp = () => { let p = ""; while (s[i] === "." && /[A-Za-z]/.test(s[i + 1] || "")) { i++; let n = ""; while (i < s.length && /\w/.test(s[i])) n += s[i++]; p += (p ? "." : "") + n; } return p || undefined; };
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === ",") { T.push({ t: "comma" }); i++; continue; }
    if (c === '"' || c === "'") { let v = ""; i++; while (i < s.length) { if (s[i] === c && s[i + 1] === c) { v += c; i += 2; continue; } if (s[i] === c) break; if (c === '"' && s[i] === "`" && i + 1 < s.length) { v += s[i + 1]; i += 2; continue; } v += s[i++]; } if (i >= s.length) throw new PSErr("文字列に終了文字 " + c + " がありません。", { cat: "ParserError: (:) [], ParentContainsErrorRecordException", fq: "TerminatorExpectedAtEndOfString" }); i++; T.push({ t: "str", v, q: true }); continue; }
    if (c === "(") { const e = balanced(s, i, "(", ")"); const src = s.slice(i + 1, e); i = e + 1; T.push({ t: "sub", src, prop: readProp() }); continue; }
    if (c === "@" && s[i + 1] === "(") { const e = balanced(s, i + 1, "(", ")"); T.push({ t: "sub", src: s.slice(i + 2, e), arr: true }); i = e + 1; continue; }
    if (c === "@" && s[i + 1] === "{") { const e = balanced(s, i + 1, "{", "}"); T.push({ t: "hash", src: s.slice(i + 2, e) }); i = e + 1; continue; }
    if (c === "{") { const e = balanced(s, i, "{", "}"); T.push({ t: "sb", src: s.slice(i + 1, e) }); i = e + 1; continue; }
    if (c === ">" ) { const ap = s[i + 1] === ">"; i += ap ? 2 : 1; T.push({ t: "redir", ap }); continue; }
    if (c === "-" && /[A-Za-z]/.test(s[i + 1] || "") && (i === 0 || /\s/.test(s[i - 1]))) {
      let n = ""; i++; while (i < s.length && /[\w]/.test(s[i])) n += s[i++];
      if (s[i] === ":") { i++; const j = wordEnd(i); const raw = s.slice(i, j); i = j; T.push({ t: "par", name: n, val: raw.startsWith("$") ? { t: "var", name: raw.slice(1) } : { t: "str", v: raw.replace(/^["']|["']$/g, "") } }); }
      else T.push({ t: "par", name: n });
      continue;
    }
    if (c === "$") { let n = ""; i++; while (i < s.length && /[\w:]/.test(s[i])) n += s[i++]; T.push({ t: "var", name: n, prop: readProp() }); continue; }
    const j = wordEnd(i); let v = s.slice(i, j); i = j;
    T.push({ t: "str", v: v.replace(/["']/g, ""), q: false });
  }
  // a,b,c を配列にまとめる
  const out = [];
  for (let k = 0; k < T.length; k++) {
    if (T[k].t === "comma") { const prev = out.pop(); const nx = T[++k]; if (!prev || !nx) throw new PSErr("引数リストに引数がありません。", { cat: "ParserError: (:) [], ParentContainsErrorRecordException", fq: "MissingExpressionAfterToken" }); out.push(prev.t === "arr" ? { t: "arr", items: [...prev.items, nx] } : { t: "arr", items: [prev, nx] }); continue; }
    out.push(T[k]);
  }
  return out;
}
const rawSplit = (s) => { const out = []; let cur = "", q = "", has = false; for (const c of s) { if (q) { if (c === q) q = ""; else cur += c; continue; } if (c === '"' || c === "'") { q = c; has = true; continue; } if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ""; has = false; continue; } cur += c; } if (cur || has) out.push(cur); return out; };
const getProp = (o, p) => { if (o == null) return undefined; for (const k of String(p).split(".")) { if (o == null) return undefined; const kk = Object.keys(o).find((x) => nk(x) === nk(k)); o = kk ? o[kk] : undefined; } return o; };
function parseHash(src, ctx) {
  const h = {};
  for (const part of splitTop(src, ";").flatMap((x) => x.split("\n"))) {
    const p = part.trim(); if (!p) continue; const i = p.indexOf("="); if (i < 0) continue;
    const k = p.slice(0, i).trim().replace(/^["']|["']$/g, ""); const vt = tokenize(p.slice(i + 1).trim());
    h[k] = vt.length ? evalTok(vt[0], ctx) : "";
  }
  return h;
}
function evalTok(t, ctx) {
  if (!t) return undefined;
  if (t.t === "str") return t.v;
  if (t.t === "arr") return t.items.map((x) => evalTok(x, ctx));
  if (t.t === "hash") return parseHash(t.src, ctx);
  if (t.t === "sb") return { _sb: t.src };
  if (t.t === "var") {
    const n = nk(t.name); let v;
    if (n === "true") v = true; else if (n === "false") v = false; else if (n === "null") v = null;
    else if (n === "env:computername") v = ctx.m.name; else if (n === "env:userdnsdomain") v = ctx.m.dom ? ctx.m.dom.toUpperCase() : undefined; else if (n === "env:username") v = (termUser(ctx.m).split("\\")[1]) || "";
    else if (n === "_") v = ctx.cur; else v = ctx.vars[n];
    return t.prop ? getProp(v, t.prop) : v;
  }
  if (t.t === "sub") {
    const r = runPipeline(t.src, ctx);
    let v = r.objs ? (r.objs.length === 1 && !t.arr ? r.objs[0] : r.objs) : r.text != null ? r.text.replace(/\n+$/, "") : undefined;
    return t.prop ? (Array.isArray(v) ? v.map((x) => getProp(x, t.prop)) : getProp(v, t.prop)) : v;
  }
  return undefined;
}
const truthy = (v) => !(v === false || v === "false" || v === "$false" || v === 0 || v === "0" || v == null);
function matchParam(spec, name) {
  const all = [...(spec.params || []), ...(spec.sw || []), ...COMMON_SW, ...COMMON_P];
  const ex = all.find((p) => nk(p) === nk(name)); if (ex) return ex;
  const al = spec.palias && Object.keys(spec.palias).find((k) => nk(k) === nk(name)); if (al) return spec.palias[al];
  const pre = all.filter((p) => nk(p).startsWith(nk(name)));
  if (pre.length === 1) return pre[0];
  if (pre.length > 1) throw new PSErr(`パラメーター名 '${name}' があいまいです。可能性のある一致: ${pre.map((p) => "-" + p).join(" ")}`, { cat: "InvalidArgument: (:) [], ParameterBindingException", fq: "AmbiguousParameter" });
  return null;
}
function bind(spec, toks, ctx, piped) {
  const a = {}, posv = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === "redir") break;
    if (t.t === "par") {
      const pn = matchParam(spec, t.name);
      if (!pn) throw new PSErr(`パラメーター名 '${t.name}' に一致するパラメーターが見つかりません。`, { cat: "InvalidArgument: (:) [" + spec.name + "], ParameterBindingException", fq: "NamedParameterNotFound," + spec.name });
      if ((spec.sw || []).includes(pn) || COMMON_SW.includes(pn)) { a[pn] = t.val !== undefined ? truthy(evalTok(t.val, ctx)) : true; continue; }
      if (t.val !== undefined) { a[pn] = evalTok(t.val, ctx); continue; }
      const nx = toks[i + 1];
      if (!nx || nx.t === "par") throw new PSErr(`パラメーター '${pn}' の引数が見つかりません。型 'System.String' の引数を指定して、再試行してください。`, { cat: "InvalidArgument: (:) [" + spec.name + "], ParameterBindingException", fq: "MissingArgument," + spec.name });
      a[pn] = evalTok(nx, ctx); i++; continue;
    }
    posv.push(evalTok(t, ctx));
  }
  posv.forEach((v, k) => {
    const pn = (spec.pos || [])[k];
    if (pn && a[pn] === undefined) a[pn] = v;
    else if (spec.rest) (a._rest = a._rest || []).push(v);
    else throw new PSErr(`引数 '${Array.isArray(v) ? v.join(" ") : typeof v === "object" ? "System.Object" : v}' を受け付ける位置指定パラメーターが見つかりません。`, { cat: "InvalidArgument: (:) [" + spec.name + "], ParameterBindingException", fq: "PositionalParameterNotFound," + spec.name });
  });
  for (const r of piped ? [] : spec.req || []) if (a[r] === undefined || a[r] === "") {
    const v = ctx.ask(`コマンド パイプライン位置 1 のコマンドレット ${spec.name}\n次のパラメーターに値を指定してください:\n${r}:`);
    a[r] = v;
  }
  return a;
}
// ---- 実行 ----
function mkCtx(m, ans) {
  return {
    m, ans, ai: 0, vars: m.vars, cur: undefined, yesAll: false, noConfirm: false, warns: [],
    ask(text, secret) { if (this.ai < this.ans.length) return this.ans[this.ai++]; throw new NeedAns({ text, secret }); },
    confirm(target, op) {
      if (this.noConfirm || this.yesAll) return true;
      const a = nk(this.ask(`\n確認\nこの操作を実行しますか?\n対象 "${target}" に対して操作 "${op}" を実行しています。\n[Y] はい(Y)  [A] すべて続行(A)  [N] いいえ(N)  [L] すべて無視(L)  [S] 中断(S)  [?] ヘルプ (既定値は "Y"):`)) || "y";
      if (a === "a") this.yesAll = true; return a === "y" || a === "a";
    },
    warn(t) { this.warns.push(t); },
    mark(k) { S.track.ran[`${m.id}:${k}`] = S.clock; },
  };
}
function runCmd(seg, ctx, input) {
  let s = seg.trim(); if (!s) return { objs: [] };
  if (/^&\s+/.test(s)) s = s.replace(/^&\s+/, "").replace(/^"([^"]+)"|^'([^']+)'/, (x, p1, p2) => (p1 || p2).replace(/\s/g, "_"));
  const toks = tokenize(s);
  const h = toks[0];
  if (h.t !== "str" || h.q) { const v = evalTok(h, ctx); return { objs: v === undefined ? [] : Array.isArray(v) ? v : [v] }; }
  const spec = lookupCmd(h.v);
  if (!spec || !cmdAvail(ctx.m, spec)) throw new PSErr(`用語 '${h.v}' は、コマンドレット、関数、スクリプト ファイル、または操作可能なプログラムの名前として認識されません。名前が正しく記述されていることを確認し、パスが含まれている場合はそのパスが正しいことを確認してから、再試行してください。`, { cmd: h.v, cat: `ObjectNotFound: (${h.v}:String) [], CommandNotFoundException`, fq: "CommandNotFoundException" });
  if (spec.admin && !termIsAdmin(ctx.m)) throw new PSErr(spec.adminMsg || "アクセスが拒否されました。", { cmd: spec.name, cat: "PermissionDenied: (:) [" + spec.name + "], UnauthorizedAccessException", fq: "AccessDenied," + spec.name });
  ctx.yesAll = false; ctx.noConfirm = false;
  if (spec.raw) { const rest = s.slice(s.indexOf(h.v) + h.v.length); const out = spec.run(ctx.m, rawSplit(rest), ctx, input, rest); return normOut(out); }
  const a = bind(spec, toks.slice(1), ctx, !!(input && spec.pipe));
  if (a.Confirm === false) ctx.noConfirm = true;
  if (a.WhatIf) return { text: `WhatIf: 対象 "${a.Identity || a.Name || ""}" に対して操作 "${spec.name}" を実行しています。\n` };
  if (input && spec.pipe && a[spec.pipe] === undefined && !spec.consumes) {
    const all = { objs: [], text: "" };
    for (const it of input) { const r = normOut(spec.run(ctx.m, { ...a, [spec.pipe]: it }, ctx, null)); if (r.objs) all.objs.push(...r.objs); if (r.text) all.text += r.text; }
    return all.objs.length ? { objs: all.objs, text: all.text || undefined } : { text: all.text };
  }
  return normOut(spec.run(ctx.m, a, ctx, input));
}
function normOut(r) { if (r == null) return { text: "" }; if (typeof r === "string") return { text: r }; if (Array.isArray(r)) return { objs: r }; return r; }
function runPipeline(src, ctx) {
  const segs = splitTop(src, "|"); let input = null, out = { text: "" };
  for (const seg of segs) { out = runCmd(seg, ctx, input); input = out.objs ? out.objs : out.text ? out.text.replace(/\n$/, "").split("\n") : []; }
  return out;
}
function runStatement(src, ctx) {
  const as = src.match(/^\s*\$([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/);
  if (as && !/^\s*=/.test(as[2])) {
    const r = runPipeline(as[2], ctx);
    ctx.vars[nk(as[1])] = r.objs ? (r.objs.length === 1 ? r.objs[0] : r.objs) : (r.text || "").replace(/\n$/, "");
    return { text: "" };
  }
  const red = splitTop(src, ">");
  if (red.length > 1) {
    const ap = red.length > 2 && red[1] === ""; const file = red[red.length - 1].trim().replace(/^["']|["']$/g, "");
    const r = runPipeline(red[0], ctx); const txt = render(r);
    writeFile(ctx.m, file, txt, ap); return { text: "" };
  }
  return runPipeline(src, ctx);
}
function writeFile(m, file, txt, ap) {
  const p = normWinPath(m, file); const par = parentPath(p);
  if (!fsKey(m, par)) throw new PSErr(`パス '${par}' の一部が見つかりませんでした。`, { cat: "OpenError: (:) [Out-File], DirectoryNotFoundException", fq: "FileOpenFailure,Microsoft.PowerShell.Commands.OutFileCommand" });
  const k = fsKey(m, p) || p; const old = m.fs[k] && m.fs[k].t === "f" ? m.fs[k].c : "";
  m.fs[k] = { t: "f", c: ap ? old + txt : txt, mt: S.clock };
}
// ---- 表示 ----
const VIEWS = {};
function vstr(v) {
  if (v === true) return "True"; if (v === false) return "False"; if (v == null) return "";
  if (Array.isArray(v)) return "{" + v.map(vstr).join(", ") + "}";
  if (typeof v === "object") return v._t === "SecureString" ? "System.Security.SecureString" : v._str || v.Name || v.DistinguishedName || "System.Object";
  return String(v);
}
const propsOf = (o) => (o && o._v ? o._v : Object.keys(o).filter((k) => !k.startsWith("_")));
function fmtTable(objs, props) {
  if (!objs.length) return "";
  const rows = objs.map((o) => props.map((p) => vstr(getProp(o, p)).replace(/\n/g, " ")));
  const w = props.map((p, i) => Math.min(60, Math.max(wcw(p), ...rows.map((r) => wcw(r[i])))));
  const cut = (s, n) => { if (wcw(s) <= n) return s; let o = ""; for (const c of s) { if (wcw(o + c) > n - 3) break; o += c; } return o + "..."; };
  const line = (cells) => cells.map((c, i) => (i === cells.length - 1 ? cut(c, w[i]) : padW(cut(c, w[i]), w[i]))).join(" ").replace(/\s+$/, "");
  return "\n" + line(props) + "\n" + line(props.map((p, i) => "-".repeat(Math.max(wcw(p), 1)).padEnd(0))) + "\n" + rows.map(line).join("\n") + "\n\n";
}
function fmtList(objs, props) {
  if (!objs.length) return "";
  return "\n" + objs.map((o) => { const ps = props || propsOf(o); const w = Math.max(...ps.map(wcw)); return ps.map((p) => { const v = vstr(getProp(o, p)); return padW(p, w) + " : " + v.split("\n").join("\n" + " ".repeat(w + 3)); }).join("\n"); }).join("\n\n") + "\n\n";
}
function render(r) {
  let t = r.text || "";
  if (r.objs && r.objs.length) {
    const strs = r.objs.filter((o) => o == null || typeof o !== "object"), objs = r.objs.filter((o) => o != null && typeof o === "object");
    if (strs.length) t += strs.map((x) => vstr(x)).join("\n") + "\n";
    if (objs.length) {
      const v = (objs[0]._t && VIEWS[objs[0]._t]) || null; const props = (v && v.props) || propsOf(objs[0]);
      const fmt = r.fmt || (v && v.fmt) || (props.length <= 4 ? "table" : "list");
      t += fmt === "table" ? fmtTable(objs, r.cols || props) : fmtList(objs, r.cols || (v && v.props));
    }
  }
  return t;
}
function fmtErr(e, stmt) {
  if (!e.ps) return `内部エラー: ${e.message}\n`;
  if (e.native) return e.message.replace(/\n?$/, "\n");
  const head = e.cmd || (stmt.trim().split(/\s+/)[0] || "");
  const col = Math.max(1, stmt.indexOf(head) + 1); const sp = stmt.trim();
  return `${head} : ${e.message}\n発生場所 行:1 文字:${col}\n+ ${sp}\n+ ${"~".repeat(Math.max(1, Math.min(wcw(sp), 60)))}\n    + CategoryInfo          : ${e.cat || "NotSpecified: (:) [], Exception"}\n    + FullyQualifiedErrorId : ${e.fq || "System.Exception," + head}\n\n`;
}
// 1 行を実行する（; で区切った複数の文、パスワードなどの入力待ち、出力の色分け）
function shell(m, line) { return runStatements(m, line, 0, []); }
function runStatements(m, line, start, ans) {
  const stmts = splitTop(line, ";"); const parts = [];
  for (let i = start; i < stmts.length; i++) {
    const st = stmts[i]; if (!st.trim()) continue;
    const ctx = mkCtx(m, i === start ? ans : []);
    try {
      const r = runStatement(st, ctx);
      for (const w of ctx.warns) parts.push({ t: "警告: " + w, c: "warn" });
      const t = render(r); if (t) parts.push({ t, c: "out" });
      if (r.err) parts.push({ t: r.err, c: "err" });
      if (r.reboot) return { parts, reboot: r.reboot, clear: r.clear };
      if (r.clear) parts.push({ clear: true });
    } catch (e) {
      if (e instanceof NeedAns) { for (const w of ctx.warns) parts.push({ t: "警告: " + w, c: "warn" }); return { parts, prompt: { text: e.p.text, secret: e.p.secret, fn: (a) => runStatements(m, line, i, [...(i === start ? ans : []), a]) } }; }
      if (!e.ps) console.error(e);
      for (const w of ctx.warns) parts.push({ t: "警告: " + w, c: "warn" });
      parts.push({ t: fmtErr(e, st), c: "err" });
    }
  }
  return { parts };
}
// 失敗を PowerShell のエラーとして投げる
const fail = (cmd, msg, cat, fq) => { throw new PSErr(msg, { cmd, cat, fq }); };
const nfail = (msg) => { throw new PSErr(msg, { native: true }); };
const secOf = (v) => (v && typeof v === "object" && "_sec" in v ? v._sec : v == null ? undefined : String(v));
const yes = (v) => v === true || nk(v) === "yes" || nk(v) === "true" || v === "$true";
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : String(v).split(",").map((x) => x.trim()).filter(Boolean));
