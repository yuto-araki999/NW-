const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file:///home/claude/sda/manual/manual.html'); await p.waitForTimeout(800);
  const hs='font-family:"Noto Sans CJK JP";font-size:7.5px;color:#5b6b7a;width:100%;padding:0 14mm;display:flex;justify-content:space-between;';
  await p.pdf({path:'/home/claude/sda/manual/manual.pdf',format:'A4',printBackground:true,displayHeaderFooter:true,
    headerTemplate:`<div style='${hs}'><span>SD-Access 構築手順書(ラボ編)</span><span>Catalyst Center 2.3.7 / ISE 3.3 / LAN Automation</span></div>`,
    footerTemplate:`<div style='${hs}justify-content:center;'><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    margin:{top:'16mm',bottom:'16mm',left:'14mm',right:'14mm'}});
  await b.close(); })();
