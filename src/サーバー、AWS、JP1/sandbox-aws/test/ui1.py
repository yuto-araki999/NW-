import os
import asyncio
from playwright.async_api import async_playwright
exec(open('test/helpers.py').read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width":1400,"height":900})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(400)
        await pg.screenshot(path='test/a0.png')
        # A-1
        await typ(pg,'f-mfa-c1','123456'); await typ(pg,'f-mfa-c2','654321'); await act(pg,'rootMfa'); await act(pg,'delRootKey')
        await act(pg,'page','billing'); await act(pg,'budget')
        await act(pg,'pick','A-1'); print('A-1', await goals(pg))
        # A-2
        await act(pg,'pick','A-2'); await act(pg,'ptab','iam:groups')
        await typ(pg,'f-group-name','Admins'); await chk(pg,'#f-group-policiesAdministratorAccess'); await act(pg,'group')
        await act(pg,'ptab','iam:users'); await typ(pg,'f-user-name','admin01'); await typ(pg,'f-user-pw','Passw0rd#2026'); await chk(pg,'#f-user-groupsAdmins'); await act(pg,'user')
        await act(pg,'userMfa','admin01')
        await act(pg,'page','home'); await sel(pg,'f-si-user','admin01'); await typ(pg,'f-si-pw','Passw0rd#2026'); await typ(pg,'f-si-code','111111'); await act(pg,'signin')
        await act(pg,'pick','A-2'); print('A-2', await goals(pg))
        # N-1..N-3
        await act(pg,'pick','N-1'); await typ(pg,'f-vpc-name','prod-vpc'); await typ(pg,'f-vpc-cidr','10.0.0.0/16'); await act(pg,'vpc'); print('N-1', await goals(pg))
        await act(pg,'pick','N-2')
        for n,c,az in [("prod-public-1a","10.0.1.0/24","ap-northeast-1a"),("prod-public-1c","10.0.2.0/24","ap-northeast-1c"),("prod-app-1a","10.0.11.0/24","ap-northeast-1a"),("prod-app-1c","10.0.12.0/24","ap-northeast-1c"),("prod-db-1a","10.0.21.0/24","ap-northeast-1a"),("prod-db-1c","10.0.22.0/24","ap-northeast-1c")]:
            await typ(pg,'f-subnet-name',n); await sel(pg,'f-subnet-az',az); await typ(pg,'f-subnet-cidr',c); await act(pg,'subnet')
        print('N-2', await goals(pg))
        await typ(pg,'f-subnet-name','bad'); await typ(pg,'f-subnet-cidr','10.0.1.0/25'); await act(pg,'subnet'); print('overlap msg:', (await flash(pg))[:50])
        await act(pg,'pick','N-3'); await typ(pg,'f-igw-name','prod-igw'); await act(pg,'igw')
        igw = await pg.evaluate("__sbx.A.igws.find(g=>g.name==='prod-igw').id"); vpc = await pg.evaluate("__sbx.A.vpcs.find(v=>v.name==='prod-vpc').id")
        await pg.select_option(f'select[data-act2="attachIgw"][data-arg="{igw}"]', vpc); await pg.wait_for_timeout(80)
        await act(pg,'ptab','vpc:rt'); await typ(pg,'f-rt-name','prod-public-rt'); await act(pg,'rt')
        rt = await pg.evaluate("__sbx.A.rts.find(r=>r.name==='prod-public-rt').id")
        await sel(pg, f'f-route_{rt}-target'.replace('-','_',0), igw) if False else None
        await pg.select_option(f'#f-route_{rt}-target', igw); await pg.wait_for_timeout(60); await act(pg,'route',rt)
        for n in ['prod-public-1a','prod-public-1c']:
            sid = await pg.evaluate(f"__sbx.A.subnets.find(s=>s.name==='{n}').id")
            await pg.check(f'input[data-act="assoc"][data-arg="{rt}|{sid}"]'); await pg.wait_for_timeout(80)
        await act(pg,'pick','N-3'); print('N-3', await goals(pg))
        await pg.screenshot(path='test/a1.png')
        # N-4 NAT via UI
        await act(pg,'pick','N-4'); await typ(pg,'f-nat-name','prod-nat-1a')
        sid = await pg.evaluate("__sbx.A.subnets.find(s=>s.name==='prod-public-1a').id")
        await sel(pg,'f-nat-subnet',sid); await act(pg,'eip'); await act(pg,'nat')
        print('nat msg', (await flash(pg))[:60])
        # rest by solve
        for m in ['N-4','N-5','C-1']:
            await act(pg,'pick',m); await pg.click('details.answer summary'); await act(pg,'solve')
        # C-2 via UI
        await act(pg,'pick','C-2'); await typ(pg,'f-launch-name','web-1a')
        await sel(pg,'f-launch-vpc',vpc); app = await pg.evaluate("__sbx.A.subnets.find(s=>s.name==='prod-app-1a').id"); await sel(pg,'f-launch-subnet',app)
        web = await pg.evaluate("__sbx.A.sgs.find(s=>s.name==='web-sg').id"); await chk(pg,f'#f-launch-sgs{web}'.replace('-','-'))
        await sel(pg,'f-launch-role','ec2-web-role'); await act(pg,'udSample','launch'); await act(pg,'launch')
        print('launch msg', (await flash(pg))[:80]); print('C-2', await goals(pg))
        # C-3 terminal
        await act(pg,'pick','C-3'); await act(pg,'open-ws')
        for c in ['bash','whoami','curl -I http://localhost/','curl https://checkip.amazonaws.com','ec2-metadata -i -z','aws sts get-caller-identity','aws s3 ls','nmcli','firewall-cmd --list-all']:
            await cmd(pg,c)
        print('C-3', await goals(pg))
        await pg.screenshot(path='test/a2.png')
        # C-4 via solve then browser
        await act(pg,'pick','C-4'); await pg.click('details.answer summary'); await act(pg,'solve'); print('C-4', await goals(pg))
        await act(pg,'ws','browser'); await pg.screenshot(path='test/a3.png')
        await act(pg,'ws','diagram'); await pg.screenshot(path='test/a4.png', full_page=True)
        # prepare everything for later missions
        for m in ['C-5','D-1','D-2','D-3','D-4','M-1','M-2','M-3']:
            await act(pg,'pick',m); await pg.click('details.answer summary'); await act(pg,'solve')
        await act(pg,'ws','diagram'); await pg.screenshot(path='test/a5.png', full_page=True)
        for pgname in ['home','billing','iam','security','vpc','ec2','elb','asg','ssm','rds','s3','cf','cw','sns','backup','cfn','cloudshell']:
            await act(pg,'ws','console'); await act(pg,'page',pgname)
        await act(pg,'ws','mail'); await pg.screenshot(path='test/a6.png')
        await act(pg,'pick','T-1'); await act(pg,'brk'); await act(pg,'ws','browser'); await pg.click('[data-act="browseQuick"]'); await pg.wait_for_timeout(100)
        await pg.screenshot(path='test/a7.png')
        print('done', await pg.evaluate("Object.keys(__sbx.A.done).length"), 'errors', errs)
        await pg.wait_for_timeout(500); await pg.reload(); await pg.wait_for_timeout(500)
        print('reload done', await pg.evaluate("Object.keys(__sbx.A.done).length"), 'errors', errs)
        await b.close()
asyncio.run(main())
