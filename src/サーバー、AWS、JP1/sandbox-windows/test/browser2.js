// AD 以外の役割の画面（ファイル サーバー・WSUS・証明機関・NPS・Hyper-V・PC のアプリ・構成図）を開いて確かめる（開発用）
// 例: node test/browser2.js /tmp/shots2
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const out = process.argv[2] || "/tmp/shots2"; fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html");
(async () => {
  const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const errs = [];
  for (const [tag, vp] of [["pc", { width: 1366, height: 900 }], ["sp", { width: 390, height: 844 }]]) {
    const pg = await br.newPage({ viewport: vp, deviceScaleFactor: 1 });
    pg.on("pageerror", (e) => errs.push(tag + " pageerror: " + e.message));
    pg.on("console", (m) => { if (m.type() === "error") errs.push(tag + " console: " + m.text()); });
    await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
    const shot = async (n) => { await pg.evaluate(() => { let el = document.querySelector("#work"); for (const x of document.querySelectorAll("#work *")) { const cs = getComputedStyle(x); if (/(auto|scroll)/.test(cs.overflowY) && !x.matches(".scroll, pre, .tout")) { x.style.overflowY = "visible"; x.style.maxHeight = "none"; x.style.height = "auto"; x.style.flex = "none"; } } while (el && el !== document.body) { el.style.height = "auto"; el.style.maxHeight = "none"; el.style.overflow = "visible"; el = el.parentElement; } document.documentElement.style.height = "auto"; document.body.style.height = "auto"; }); const bb = await (await pg.$("#work")).boundingBox(); await pg.screenshot({ path: `${out}/${tag}-${n}.png`, fullPage: true, clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, 4000) } }); };
    await pg.evaluate(() => { const x = window.__sbx; for (const id of ["J-1", "J-2", "J-3", "J-5", "K-2", "K-4", "L-1", "L-2", "L-3", "M-1"]) { x.prepare(id); x.doOp(() => x.MI[id].solve()); } });
    await pg.evaluate(() => { document.querySelector('[data-act="pick"][data-arg="J-4"]').click(); });
    await pg.click('[data-act="brk"]');
    await pg.click("#tab-diagram"); await shot("01-diagram");
    await pg.click("#tab-tools");
    for (const t of ["fsrv", "wsus", "certsrv", "nps", "hyperv"]) { await pg.click(`[data-act="tool"][data-arg="${t}"]`); await shot("02-" + t); }
    await pg.evaluate(() => { const S = window.__sbx.S; S.ui.gpEdit = Object.values(S.ad.gpos).find((g) => g.name === "U_Printers").id; });
    await pg.click('[data-act="tool"][data-arg="gpmc"]'); await shot("03-gpedit-printers");
    await pg.click("#tab-pc");
    for (const a of ["prn", "net", "rdp", "web", "wu"]) { await pg.click(`[data-act="pcApp"][data-arg="${a}"]`); if (a === "net") await pg.click('[data-act="pcDot1x"]'); if (a === "web") await pg.click('[data-act="pcWeb"]'); if (a === "wu") await pg.click('[data-act="pcWu"]'); await shot("04-pc-" + a); }
    await pg.click('[data-act="pcApp"][data-arg="exp"]'); await pg.fill('[data-f="exp.path"]', "\\\\FS01\\Sales"); await pg.click('[data-act="pcGo"]'); await pg.click('[data-act="pcPrev"]'); await shot("05-prev");
    await pg.close();
  }
  await br.close();
  console.log(errs.length ? errs.join("\n") : "no errors");
})().catch((e) => { console.error(e); process.exit(1); });
