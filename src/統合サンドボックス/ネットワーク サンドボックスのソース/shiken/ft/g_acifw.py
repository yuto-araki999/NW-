"""APIC の Admin › Firmware の画面を、実際のクリックで最初から最後まで通す。スクリーンショットは out/acifw/shots"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
SH = '/home/claude/lab/out/acifw/shots'
h = H(); pg = h.pg
pg.set_viewport_size({'width': 1280, 'height': 860})
h.tpl('odai3001'); [h.js("App.net.recompute(),1") for _ in range(3)]
h.js("(function(){ apicOpen(__T.dev('APIC1').id); return 1; })()"); pg.wait_for_timeout(300)
n = [0]
def shot(nm):
    n[0] += 1; pg.screenshot(path='%s/%02d_%s.png' % (SH, n[0], nm))
def C(sel, i=0):
    el = pg.locator('#apicWin ' + sel).nth(i); el.click(); pg.wait_for_timeout(150)
def nav(label):
    pg.locator('#apicWin .ap-nav a, #apicWin .ap-nav button, #apicWin [data-nav]').filter(has_text=label).first.click(); pg.wait_for_timeout(150)
def adv(ms):
    for _ in range(ms // 1000): h.js("(function(){ AFW_SKEW+=1000; App.net.afwTick(); App.net.recompute(); apicRender(); return 1; })()")
def txt(): return pg.locator('#apicWin').inner_text()
C('[data-top="admin"]'); shot('admin_fw_dash')
h.ok('Firmware' in txt(), 'Admin タブが開ける', txt()[:400])
C('[data-sub="impexp"]'); pg.locator('#apicWin [data-form="afwexp"] [data-k="name"]').fill('BEFORE-UPGRADE'); C('[data-a="afw-export"]'); shot('export')
h.ok('ce2_BEFORE-UPGRADE' in txt(), 'Configuration Export ができる', txt()[-600:])
C('[data-sub="fw"]'); nav('Images'); C('[data-a="afw-imgform"]'); shot('img_form')
pg.locator('#apicWin [name="afwpc"]').nth(0).check(); C('[data-a="afw-imgadd"]')
C('[data-a="afw-imgform"]'); pg.locator('#apicWin [name="afwpc"]').nth(1).check(); C('[data-a="afw-imgadd"]'); adv(2000); shot('img_downloading')
adv(8000); shot('img_done'); t = txt()
h.ok(t.count('Downloaded') >= 2 and '4f1c9a2e7b3d5a60c8e1f2a9b7d4c613' in t, 'Images に 2 つとも Downloaded と MD5', t[-800:])
nav('Controllers'); shot('ctl'); C('[data-a="afwz-ctl"]'); shot('ctl_wz0')
pg.locator('#apicWin [name="afwimg"]').first.check(); C('[data-a="afwz-next"]'); shot('ctl_wz_val')
h.ok('バックアップ' in txt() or 'Export' in txt(), 'APIC の Validation が出る', txt()[-800:])
C('[data-a="afwz-next"]'); shot('ctl_wz_confirm'); C('[data-a="afw-ctlinst"]'); adv(4000); shot('ctl_installing')
adv(30000); pg.wait_for_timeout(200)
if not pg.locator('#apicWin').is_visible():
    h.js("(function(){ apicOpen(__T.dev('APIC1').id); return 1; })()")
C('[data-top="admin"]'); nav('Controllers'); shot('ctl_done'); h.ok('6.0(9e)' in txt() and 'Completed' in txt(), 'APIC は 6.0(9e)・Completed', txt()[-800:])
for name, nodes in [('ODD', ['101', '103', '201']), ('EVEN', ['102', '104', '202'])]:
    nav('Switches'); C('[data-a="afwz-sw"]')
    pg.locator('#apicWin [data-form="afwz"] [data-k="name"]').fill(name)
    for x in nodes: pg.locator('#apicWin [data-k="nodes"][value="%s"]' % x).check()
    if name == 'ODD': shot('sw_wz0')
    C('[data-a="afwz-next"]'); pg.locator('#apicWin [name="afwsimg"]').first.check()
    if name == 'ODD': shot('sw_wz1')
    C('[data-a="afwz-next"]')
    if name == 'ODD': shot('sw_wz_val')
    C('[data-a="afwz-next"]')
    if name == 'ODD': shot('sw_wz_confirm')
    C('[data-a="afw-grpsave"]')
adv(8000); nav('ODD'); shot('grp_ready'); h.ok('Ready to Install' in txt(), 'ODD が Ready to Install', txt()[-600:])
C('[data-a="afw-grpinst"]'); adv(8000); shot('grp_upgrading')
adv(16000); nav('EVEN'); C('[data-a="afw-grpinst"]'); adv(24000)
nav('Dashboard'); shot('dash_done'); t = txt()
h.ok('16.0(9e)' in t, 'Dashboard にスイッチの新しい版', t[-1000:])
# ノードの画面の GIR ボタン
C('[data-top="fabric"]'); pg.wait_for_timeout(150)
h.js("(function(){ const A=App.apic; A.view='node'; A.obj='102'; apicRender(); return 1; })()"); shot('node102')
h.ok('Maintenance (GIR)' in txt(), 'ノードの画面に Maintenance (GIR) ボタン', txt()[-600:])
print('pageerrors', h.errors[:5]); h.ok(not h.errors, 'ページのエラーが無い', '\n'.join(h.errors[:5]))
h.done()
