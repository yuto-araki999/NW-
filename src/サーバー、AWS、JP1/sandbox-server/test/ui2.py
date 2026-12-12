import os
import asyncio, json
from playwright.async_api import async_playwright
async def goals(pg):
    return await pg.evaluate("()=>[...document.querySelectorAll('.goals li')].map(l=>l.classList.contains('ok')?'o':(l.classList.contains('opt')?'-':'x')).join('')")
async def sel(pg, id, val):
    await pg.select_option('#'+id, val); await pg.wait_for_timeout(60)
async def typ(pg, id, val):
    await pg.fill('#'+id, val); await pg.dispatch_event('#'+id, 'change'); await pg.wait_for_timeout(30)
async def cmd(pg, c):
    await pg.fill('#tcmd', c); await pg.press('#tcmd', 'Enter'); await pg.wait_for_timeout(60)
async def act(pg, a, arg=None):
    q = f'[data-act="{a}"]' + (f'[data-arg="{arg}"]' if arg is not None else '')
    await pg.click(q); await pg.wait_for_timeout(80)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width":1400,"height":900})
        errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(400)
        # P-1
        await sel(pg,'rk-u','U20'); await pg.check('#rk-rail'); await pg.wait_for_timeout(60)
        await sel(pg,'cb-psu1','PDU-A'); await sel(pg,'cb-psu2','PDU-B'); await sel(pg,'cb-nic1','SW1 Gi1/0/11'); await sel(pg,'cb-nic2','SW2 Gi1/0/11'); await sel(pg,'cb-bmc','管理SW Gi1/0/5')
        await act(pg,'phys-power')
        print('P-1', await goals(pg))
        await pg.screenshot(path='test/p1.png')
        # P-2
        await act(pg,'pick','P-2')
        for k,v in [('bmc-ip','192.168.99.11'),('bmc-mask','255.255.255.0'),('bmc-gw','192.168.99.1'),('bmc-ntp','192.168.10.123')]: await typ(pg,k,v)
        await act(pg,'bmc-apply'); await pg.fill('#bmc-pw1','NewBmc#2026'); await pg.fill('#bmc-pw2','NewBmc#2026'); await act(pg,'bmc-pw')
        print('P-2', await goals(pg))
        # P-3
        await act(pg,'pick','P-3')
        for k,v in [('bi-bm','UEFI'),('bi-sb','有効'),('bi-fb','仮想メディア（BMC）'),('bi-pp','パフォーマンス'),('bi-ac','前回の状態に戻す')]: await sel(pg,k,v)
        await act(pg,'bios-save'); print('P-3', await goals(pg))
        await pg.screenshot(path='test/p3.png')
        # P-4
        await act(pg,'pick','P-4')
        await pg.click('[data-act="raid-pick"][data-arg="0"]'); await pg.wait_for_timeout(50); await pg.click('[data-act="raid-pick"][data-arg="1"]'); await pg.wait_for_timeout(50)
        await sel(pg,'rd-lv','RAID1'); await sel(pg,'rd-wb','wb'); await act(pg,'raid-create')
        for i in ['2','3','4']: await pg.click(f'[data-act="raid-pick"][data-arg="{i}"]'); await pg.wait_for_timeout(50)
        await sel(pg,'rd-lv','RAID5'); await act(pg,'raid-create')
        await sel(pg,'rd-hs','5'); await sel(pg,'rd-boot','VD0')
        await act(pg,'raid-fail'); await act(pg,'raid-replace')
        print('P-4', await goals(pg))
        await pg.screenshot(path='test/p4.png', full_page=True)
        # P-5
        await act(pg,'pick','P-5'); await act(pg,'iso-on'); await act(pg,'phys-reboot')
        await sel(pg,'phys-inst-tz','Asia/Tokyo'); await sel(pg,'phys-inst-soft','最小限のインストール'); await sel(pg,'phys-inst-dest','VD0'); await sel(pg,'phys-inst-part','custom')
        await pg.screenshot(path='test/p5a.png', full_page=True)
        await typ(pg,'phys-inst-un','admin01'); await typ(pg,'phys-inst-upw','Passw0rd#2026'); await pg.check('#phys-inst-uadm'); await pg.wait_for_timeout(80)
        await act(pg,'phys-install'); await act(pg,'phys-reboot')
        msg = await pg.inner_text('.flash'); print('reboot1:', msg[:60])
        await act(pg,'iso-off'); await act(pg,'phys-reboot')
        print('P-5', await goals(pg))
        # L-1 via terminal
        await act(pg,'pick','L-1')
        await cmd(pg,'nmcli con show'); await cmd(pg,'sudo -i'); await cmd(pg,'Passw0rd#2026')
        await cmd(pg,'hostnamectl set-hostname tky-web01')
        await cmd(pg,'nmcli con mod ens1f0 ipv4.method manual ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53')
        await cmd(pg,'nmcli con up ens1f0'); await cmd(pg,'ping -c 2 192.168.10.1')
        print('L-1', await goals(pg))
        await pg.screenshot(path='test/l1.png')
        # L-2 with editor
        await act(pg,'pick','L-2'); await cmd(pg,'timedatectl set-timezone Asia/Tokyo'); await cmd(pg,'vi /etc/chrony.conf')
        ta = await pg.input_value('#ed-ta'); ta = ta.replace('pool 2.rocky.pool.ntp.org iburst','#pool 2.rocky.pool.ntp.org iburst\nserver 192.168.10.123 iburst')
        await pg.fill('#ed-ta', ta); await pg.screenshot(path='test/ed.png'); await act(pg,'ed-save')
        await cmd(pg,'systemctl restart chronyd'); await cmd(pg,'chronyc sources')
        print('L-2', await goals(pg))
        # tab completion
        await pg.fill('#tcmd','cat /etc/chr'); await pg.press('#tcmd','Tab'); print('tab:', await pg.input_value('#tcmd')); await pg.fill('#tcmd','')
        # L-8 prepare then interactive mysql on db
        await act(pg,'pick','L-8'); await act(pg,'prep')
        print('after prep L-8', await goals(pg), 'term', await pg.evaluate('__sbx.S.termMid'))
        await cmd(pg,'sudo -i'); await cmd(pg,'Passw0rd#2026')
        for c in ['nmcli con mod ens192 ipv4.method manual ipv4.addresses 192.168.20.31/24 ipv4.gateway 192.168.20.1 ipv4.dns 192.168.10.53','nmcli con up ens192','dnf install -y mariadb-server','systemctl enable --now mariadb','mysql_secure_installation','','n','Y','DbRoot#2026','DbRoot#2026','Y','Y','Y','Y','mysql','CREATE DATABASE shop;',"CREATE USER 'app'@'192.168.10.%' IDENTIFIED BY 'AppPass#2026';","GRANT ALL PRIVILEGES ON shop.* TO 'app'@'192.168.10.%';",'USE shop;','CREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50),','price INT);',"INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);",'SELECT * FROM items;','exit',"firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"192.168.10.0/24\" service name=\"mysql\" accept'",'firewall-cmd --reload']:
            await cmd(pg,c)
        print('L-8', await goals(pg))
        await pg.screenshot(path='test/l8.png')
        # T-3
        await act(pg,'pick','T-3'); await act(pg,'brk')
        await pg.wait_for_timeout(200); await pg.screenshot(path='test/t3a.png')
        for c in ['journalctl -xb','vi /etc/fstab']: await cmd(pg,c)
        ta = await pg.input_value('#ed-ta'); await pg.fill('#ed-ta', ta.replace('datalvv','datalv')); await act(pg,'ed-save')
        for c in ['systemctl daemon-reload','mount -a','systemctl default','systemctl enable --now httpd']: await cmd(pg,c)
        print('T-3', await goals(pg))
        await pg.screenshot(path='test/t3b.png')
        # map + virt
        await act(pg,'ws','map'); await pg.screenshot(path='test/map.png', full_page=True)
        await act(pg,'pick','V-3'); await pg.screenshot(path='test/v3.png', full_page=True)
        await act(pg,'pick','V-1'); await pg.screenshot(path='test/v1.png', full_page=True)
        print('done count', await pg.evaluate('Object.keys(__sbx.S.done).length'))
        print('errors', errs)
        # reload persistence
        await pg.wait_for_timeout(400); await pg.reload(); await pg.wait_for_timeout(400)
        print('after reload done', await pg.evaluate('Object.keys(__sbx.S.done).length'), 'errors', errs)
        await b.close()
asyncio.run(main())
