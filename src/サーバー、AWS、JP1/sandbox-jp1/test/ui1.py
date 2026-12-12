import os
import asyncio, sys
from playwright.async_api import async_playwright
exec(open('test/helpers.py').read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width":1400,"height":900})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append('console:'+m.text) if m.type in ('error','warning') else None)
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(400)
        await pg.screenshot(path='test/s0.png')
        await act(pg,'pick','B-1'); await act(pg,'open-ws')
        await cmd(pg,'cat /media/jp1/README.txt'); await cmd(pg,'/media/jp1/X64LIN/setup /media/jp1'); await cmd(pg,'1,2,4,5,6,8')
        print('B-1', await goals(pg)); await pg.screenshot(path='test/s1.png')
        for m in ['B-2','B-3','B-4','S-1','S-2','S-3','J-1','J-2']: await solve(pg,m)
        # J-3 PC install + login
        await act(pg,'pick','J-3'); await act(pg,'open-ws'); await act(pg,'pcapp','inst')
        await chk(pg,'[data-farr="pcinst.sel"][value="aview"]'); await chk(pg,'[data-farr="pcinst.sel"][value="iview"]'); await act(pg,'pcInstall')
        await act(pg,'pcapp','aview'); await fill(pg,'alog.user','jp1admin'); await fill(pg,'alog.pw','wrong'); await fill(pg,'alog.host','jp1mgr01'); await act(pg,'aviewLogin'); print('bad login:', await toast(pg))
        await fill(pg,'alog.pw','jp1pass'); await act(pg,'aviewLogin'); print('J-3', await goals(pg))
        # J-4 define via View
        await act(pg,'pick','J-4'); await act(pg,'aSel','/')
        await selv(pg,'anew.ty','g'); await fill(pg,'anew.name','SALES'); await act(pg,'aNewUnit')
        await selv(pg,'anew.ty','n'); await fill(pg,'anew.name','DAILY_SALES'); await act(pg,'aNewUnit')
        jobs=[('EXTRACT','AP01','/opt/batch/extract.sh',[]),('AGGREGATE','AP02','/opt/batch/aggregate.sh',['EXTRACT']),('REPORT','AP01','/opt/batch/report.sh',['AGGREGATE']),('BACKUP','DB01','/opt/batch/backup_db.sh',[])]
        for (n,a,s,pv) in jobs:
            await act(pg,'aJobNew'); await fill(pg,'ajf.name',n); await selv(pg,'ajf.agent',a); await fill(pg,'ajf.script',s)
            for q in ['EXTRACT','AGGREGATE','REPORT']:
                loc = pg.locator(f'[data-farr="ajf.prev"][value="{q}"]')
                if await loc.count():
                    if q in pv: await loc.check()
                    else: await loc.uncheck()
            await act(pg,'aJobSave'); t=await toast(pg); print(' save',n,t[:40])
        print('J-4', await goals(pg)); await pg.screenshot(path='test/s2.png')
        # J-5 run
        await act(pg,'pick','J-5'); await act(pg,'aEntry','now'); await act(pg,'tick','10')
        await act(pg,'aJob','EXTRACT'); print('J-5', await goals(pg)); await pg.screenshot(path='test/s3.png', full_page=False)
        # J-7 break & fix via UI
        await act(pg,'pick','J-7'); await act(pg,'brk'); await act(pg,'aTab','mon')
        st = await pg.evaluate("()=>{const g=__sbx.S.m.jp1mgr01.jp1.ajs.gens.slice(-1)[0];return g.st+' '+JSON.stringify(Object.fromEntries(Object.entries(g.jobs).map(([k,v])=>[k,v.st])))}"); print(' after brk', st)
        await act(pg,'aJob','AGGREGATE'); print(' detail:', (await pg.locator('.amain .card').last.inner_text())[:300].replace('\n',' | '))
        await act(pg,'ws','term'); await act(pg,'term-pick','ap02'); await cmd(pg,'ls -l /etc/batch'); await cmd(pg,'mv /etc/batch/aggregate.conf.old /etc/batch/aggregate.conf'); print(await term(pg,4))
        await act(pg,'ws','pc'); await act(pg,'aRerun'); await act(pg,'tick','10'); print('J-7', await goals(pg))
        await pg.screenshot(path='test/s4.png')
        for m in ['J-8','I-1']: await solve(pg,m)
        # I-2 via IM View
        await act(pg,'pick','I-2'); await act(pg,'open-ws'); await fill(pg,'ilog.user','jp1admin'); await fill(pg,'ilog.pw','jp1pass'); await fill(pg,'ilog.host','jp1mgr01'); await act(pg,'iviewLogin')
        await act(pg,'iTab','cf')
        for h in ['ap01','ap02','db01','nnmi01']: await fill(pg,'icf.host',h); await act(pg,'iHierAdd')
        await act(pg,'iApply'); print(' apply:', await toast(pg))
        await act(pg,'ws','term'); await act(pg,'term-pick','ap01'); await cmd(pg,'jevsend -i 100 -m "転送テスト" -e SEVERITY=Error')
        await act(pg,'ws','pc'); await act(pg,'iTab','ev'); print('I-2', await goals(pg)); await pg.screenshot(path='test/s5.png')
        # I-5 auto action via UI
        await solve(pg,'I-3'); await solve(pg,'I-4')
        await act(pg,'pick','I-5'); await act(pg,'ws','term'); await act(pg,'term-pick','jp1mgr01')
        await cmd(pg,"sed -i 's/^SMTPServer=$/SMTPServer=mail.lab.local/' /etc/opt/jp1imm/conf/jimmail/jimmail.conf"); await cmd(pg,'jimmail -to ops@lab.local -s テスト -b テスト'); print(await term(pg,2))
        await act(pg,'ws','pc'); await act(pg,'pcapp','iview'); await act(pg,'iTab','act')
        await fill(pg,'iact.name','ジョブ異常をメール'); await fill(pg,'iact.id','00004107'); await fill(pg,'iact.target','jp1mgr01'); await fill(pg,'iact.cmd','jimmail -to ops@lab.local -s "JP1 障害通知 $EVHOST" -b "$EVMSG"'); await act(pg,'iActAdd'); print(' add act:', await toast(pg))
        await act(pg,'ws','term'); await act(pg,'term-pick','ap02'); await cmd(pg,'mv /etc/batch/aggregate.conf /tmp/'); await act(pg,'term-pick','jp1mgr01'); await cmd(pg,'ajsentry -n /SALES/DAILY_SALES')
        await act(pg,'tick','10'); print('I-5', await goals(pg))
        await act(pg,'ws','pc'); await act(pg,'pcapp','iview'); await act(pg,'iTab','act'); await pg.screenshot(path='test/s6.png')
        await act(pg,'ws','mail'); await act(pg,'mailOpen','0'); await pg.screenshot(path='test/s7.png')
        await act(pg,'ws','term'); await act(pg,'term-pick','ap02'); await cmd(pg,'mv /tmp/aggregate.conf /etc/batch/aggregate.conf')
        # P via browser
        for m in ['P-1','P-2']: await solve(pg,m)
        await act(pg,'pick','P-3'); await act(pg,'open-ws'); await act(pg,'pfmLogout'); await fill(pg,'pfml.user','ADMINISTRATOR'); await act(pg,'pfmLogin')
        await act(pg,'pfmTab','alarm'); await fill(pg,'pfmc.name','LAB_UNIX'); await act(pg,'pfmCopy'); print(' copy:', await toast(pg))
        await chk(pg,'[data-f="pal_LAB_UNIX.jp1"]')
        for h in ['ap01','ap02','db01']: await chk(pg,f'[data-farr="pbind_LAB_UNIX.ids"][value="UA1{h}"]')
        await act(pg,'pfmSave','LAB_UNIX'); print('P-3', await goals(pg), await toast(pg)); await pg.screenshot(path='test/s8.png')
        await act(pg,'pick','P-4'); await act(pg,'open-ws'); await cmd(pg,'dnf install -y stress-ng',150); await cmd(pg,'stress-ng --cpu 2 --timeout 10m'); await act(pg,'tick','10'); print('P-4', await goals(pg))
        await act(pg,'ws','browser'); await act(pg,'bQuick','http://jp1mgr01:20358/PFMWebConsole/login.do'); await act(pg,'pfmTab','rep'); await act(pg,'pfmRep','db01'); await pg.screenshot(path='test/s9.png')
        # NNMi
        await act(pg,'pick','N-1'); await act(pg,'ws','term'); await act(pg,'term-pick','nnmi01'); await cmd(pg,'ovstart')
        await act(pg,'ws','browser'); await act(pg,'bQuick','http://nnmi01/nnm/'); await fill(pg,'nnml.user','system'); await fill(pg,'nnml.pw','nnmpass'); await act(pg,'nnmLogin')
        await act(pg,'nnmTab','cfg'); await fill(pg,'nnmc.c','jp1-ro'); await act(pg,'nnmCommAdd'); await fill(pg,'nnms.h','core-sw01'); await act(pg,'nnmSeedAdd'); await chk(pg,'[data-f="nnmd.auto"]'); await act(pg,'nnmDisc'); print(' disc:', await toast(pg))
        print('N-1', await goals(pg))
        await act(pg,'pick','N-2'); await act(pg,'brk'); await act(pg,'nnmTab','cfg'); await chk(pg,'[data-f="nnmeg.conv"]'); await chk(pg,'[data-farr="nnmeg.sev"][value="Minor"]'); await act(pg,'nnmEg'); await act(pg,'tick','10')
        await act(pg,'nnmTab','inc'); print('N-2', await goals(pg)); await pg.screenshot(path='test/s10.png')
        await act(pg,'ws','browser'); await act(pg,'bQuick','http://jp1mgr01:20703/login'); await pg.screenshot(path='test/s11.png')
        await act(pg,'ws','diagram'); await pg.screenshot(path='test/s12.png', full_page=True)
        for m in ['T-1','T-2','T-3','F-1','F-2','J-6']: await solve(pg,m)
        n = await pg.evaluate("()=>__sbx.S? Object.keys(__sbx.S.done).length:0"); await act(pg,'pick','F-2')
        print('done', await pg.evaluate("()=>{const s=__sbx; return s.MI && Object.keys(s.MI).filter(k=>s.missionDone(k)).length}"))
        print('errors', errs[:8])
        await b.close()
asyncio.run(main())
