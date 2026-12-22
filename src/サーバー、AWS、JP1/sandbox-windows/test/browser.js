// ブラウザーで開いて、エラーが出ないかと見た目を確かめる（開発用）
// 例: node test/browser.js /tmp/shots
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const out = process.argv[2] || "/tmp/shots"; fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html");
(async () => {
  const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const errs = [];
  for (const [tag, vp] of [["pc", { width: 1366, height: 900 }], ["sp", { width: 390, height: 844 }]]) {
    const pg = await br.newPage({ viewport: vp, deviceScaleFactor: 1 });
    pg.on("pageerror", (e) => errs.push(tag + " pageerror: " + e.message));
    pg.on("console", (m) => { if (m.type() === "error") errs.push(tag + " console: " + m.text()); });
    await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
    const shot = async (n) => pg.screenshot({ path: `${out}/${tag}-${n}.png`, fullPage: tag === "pc" });
    await shot("01-start");
    // 端末でコマンドを打つ
    await pg.click("#tab-term"); await pg.fill("#tcmd", "ipconfig"); await pg.press("#tcmd", "Enter"); await pg.fill("#tcmd", "Get-ADUser x"); await pg.press("#tcmd", "Enter");
    await shot("02-term");
    // 途中まで自動で進める
    await pg.evaluate(() => { const x = window.__sbx; x.prepare("G-7"); x.prepare("G-3"); window.__sbx.doOp(() => window.__sbx.MI["G-3"].solve()); });
    await pg.evaluate(() => { document.querySelector('[data-act="pick"][data-arg="G-7"]').click(); });
    await pg.click('[data-act="brk"]');
    await pg.click("#tab-term"); await pg.click('[data-act="term-pick"][data-arg="PC01"]'); await pg.fill("#tcmd", "gpresult /r /scope user"); await pg.press("#tcmd", "Enter");
    await shot("03-term-pc01");
    await pg.click("#tab-tools"); await shot("04-aduc");
    await pg.click('[data-act="tool"][data-arg="gpmc"]'); await shot("05-gpmc");
    await pg.evaluate(() => { const S = window.__sbx.S; S.ui.gpSel = "gpo:" + Object.values(S.ad.gpos).find((g) => g.name === "U_Sales_ScreenLock").id; S.ui.gpTab2 = "deleg"; });
    await pg.click('[data-act="tool"][data-arg="gpmc"]'); await shot("06-gpmc-gpo");
    await pg.evaluate(() => { const S = window.__sbx.S; S.ui.gpEdit = Object.values(S.ad.gpos).find((g) => g.name === "U_Drive_Map").id; });
    await pg.click('[data-act="tool"][data-arg="gpmc"]'); await shot("07-gpedit");
    await pg.click('[data-act="tool"][data-arg="dns"]'); await shot("08-dns");
    await pg.click("#tab-pc"); await shot("09-pc");
    await pg.click('[data-act="pcApp"][data-arg="exp"]'); await shot("10-explorer");
    await pg.click('[data-act="pcSignOut"]'); await shot("11-lock");
    await pg.click("#tab-diagram"); await shot("12-diagram");
    await pg.close();
  }
  await br.close();
  console.log(errs.length ? errs.join("\n") : "no errors");
})().catch((e) => { console.error(e); process.exit(1); });
