// manual.html → PDF(Playwright / Chromium)
const { chromium } = require('playwright');
const path = require('path');
(async()=>{ const here=__dirname; const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file://'+path.join(here,'manual.html')); await p.waitForTimeout(800);
  const hs='font-family:"Noto Sans CJK JP";font-size:8px;color:#5b6178;width:100%;padding:0 14mm;display:flex;justify-content:space-between;';
  await p.pdf({path:path.join(here,'manual.pdf'),format:'A4',printBackground:true,displayHeaderFooter:true,
    headerTemplate:`<div style='${hs}'><span>無線 LAN 構築手順書(ラボ編)</span><span>Catalyst 9800 17.12 / HA SSO / ISE 3.3 / Web 認証 / FlexConnect</span></div>`,
    footerTemplate:`<div style='${hs}justify-content:center;'><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    margin:{top:'16mm',bottom:'16mm',left:'14mm',right:'14mm'}});
  await b.close(); })();
