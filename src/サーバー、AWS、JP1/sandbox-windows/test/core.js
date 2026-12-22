// すべてのミッションを順に「前提を整える → (障害を起こす) → 自動で解く」で実行し、達成になるかを確かめる
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..");
const files = fs.readdirSync(path.join(dir, "js")).filter((f) => /^(0\d|10)-/.test(f)).sort();
const src = files.map((f) => fs.readFileSync(path.join(dir, "js", f), "utf8")).join("\n");
const run = new Function("ONLY", src + `
freshState();
const out = []; const t0 = Date.now();
for (const ms of MISSIONS) {
  const id = ms.id; if (ONLY && !ONLY.includes(id)) continue;
  try {
    prepare(id);
    if (ms.brk) { ms.brk(); S.track["brk_" + id] = true; out.push(id + " broken: " + goalsState(ms).map((g) => (g.ok ? "o" : "x")).join("")); }
    const r = doOp(() => ms.solve()); if (!r.ok) out.push(id + " SOLVE ERR " + r.e);
  } catch (e) { out.push(id + " ERR " + e.stack.split("\\n").slice(0, 4).join(" | ")); continue; }
  const g = goalsState(ms); const d = missionDone(id); if (d) S.done[id] = true;
  out.push(id + " " + (d ? "DONE" : "FAIL") + " " + g.map((x) => (x.ok ? "o" : x.opt ? "-" : "X")).join("") + " " + fmtT(S.clock) + (d ? "" : "  :: " + g.filter((x) => !x.ok && !x.opt).map((x) => x.t).join(" / ")));
}
out.push("done " + Object.keys(S.done).length + "/" + MISSIONS.length + "  " + (Date.now() - t0) + "ms  state " + (JSON.stringify(S).length / 1024 | 0) + "KB");
return out.join("\\n");`);
if (process.argv[2] === "each") { const ids = [...src.matchAll(/\{ id: "([A-Z]-\d)"/g)].map((x) => x[1]); for (const id of ids) { const r = run([id]).split("\n").filter((l) => l.startsWith(id + " ") && !/broken/.test(l)); console.log(r.join(" ")); } }
else console.log(run(process.argv[2] ? process.argv[2].split(",") : null));
