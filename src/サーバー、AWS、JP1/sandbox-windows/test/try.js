// 開発用：標準入力の JSON（[["DC01","コマンド",["答え",...]], ...]）を順に実行して表示する
// 例: echo '[["DC01","hostname"]]' | node test/try.js
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..");
const files = fs.readdirSync(path.join(dir, "js")).filter((f) => /^(0\d|10)-/.test(f)).sort();
const src = files.map((f) => fs.readFileSync(path.join(dir, "js", f), "utf8")).join("\n");
const L = JSON.parse(fs.readFileSync(0, "utf8"));
const run = new Function("LINES", "PREP", src + `
freshState();
if (PREP) { const ids = PREP.split(","); for (const id of ids) prepare(id); for (const id of ids) { const ms = MI[id]; if (ms.brk && !S.track["brk_" + id]) { ms.brk(); S.track["brk_" + id] = true; } doOp(() => ms.solve()); } }
const out = [];
function exec(id, line, ans) {
  const m = S.m[id]; if (id === "TICK") { tick(+line * 60); return "(+" + line + "min)"; }
  if (id === "JS") { try { return String(eval(line)); } catch (e) { return "JSERR " + e.message; } }
  let r = shell(m, line), k = 0; const pr = [];
  for (const p of r.parts || []) pr.push(p.clear ? "[clear]" : (p.c === "err" ? "!! " : "") + p.t);
  while (r.prompt) { pr.push("?" + r.prompt.text.split("\\n").pop() + " "); const a = (ans || [])[k++]; if (a === undefined) { pr.push("(no answer)"); break; } r = r.prompt.fn(a); for (const p of r.parts || []) pr.push((p.c === "err" ? "!! " : "") + p.t); }
  if (r.reboot) { if (r.reboot === "stop") m.power = false; else bootUp(m); pr.push("[reboot " + r.reboot + "]"); }
  simStep(); return pr.join("");
}
for (const [id, line, ans] of LINES) out.push("### " + id + "> " + line + "\\n" + exec(id, line, ans));
return out.join("\\n");`);
console.log(run(L, process.env.PREP || ""));
