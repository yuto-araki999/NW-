"""SD-WAN Manager の Maintenance の画面を、実際のクリックで通す。スクリーンショットは out/sdwfw/shots"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
SH = '/home/claude/lab/out/sdwfw/shots'
for f in os.listdir(SH): os.remove(os.path.join(SH, f))
h = H(); pg = h.pg; pg.set_viewport_size({'width': 1280, 'height': 860})
h.tpl('odai3005')
n = [0]
def shot(nm): n[0] += 1; pg.screenshot(path='%s/%02d_%s.png' % (SH, n[0], nm))
def C(sel, i=0): pg.locator('#sdmWin ' + sel).nth(i).click(); pg.wait_for_timeout(150)
def adv(ms):
    for _ in range(ms // 1000): h.js("(function(){ SFW_SKEW+=1000; App.net.sfwTick(); App.net.recompute(); sdmRender(); return 1; })()")
def txt(): return pg.locator('#sdmWin').inner_text()
def login():
    h.js("(function(){ sdmOpen(__T.dev('MANAGER').id); return 1; })()"); pg.wait_for_timeout(200)
    if pg.locator('#sdmWin [data-form="login"]').count():
        pg.locator('#sdmWin [data-form="login"] [data-k="p"]').fill('Sandbox#1'); C('[data-a="login"]')
def sel(host):
    pg.locator('#sdmWin tr', has_text=host).locator('[data-k="dev"]').check()
def dlg(k, ver, act=False):
    C('[data-a="sfwDlg"][data-o="%s"]' % k); pg.locator('#sdmWin [data-form="sfwdlg"] select').select_option(ver)
    if act: pg.locator('#sdmWin [data-form="sfwdlg"] [data-k="act"]').check()
    C('[data-a="sfwGo"]')
login(); C('[data-top="maint"]'); shot('repo'); h.ok('Software Repository' in txt(), 'Maintenance タブが開く', txt()[:300])
for i in range(3):
    C('[data-a="sfwAddForm"]')
    if i == 0: shot('add_form')
    pg.locator('#sdmWin [name="sfwpc"]').nth(i).check(); C('[data-a="sfwUpload"]')
adv(4000); shot('repo_done'); h.ok(txt().count('Manager') >= 3 and 'c8000be-universalk9.17.15.01a.SPA.bin' in txt(), 'Software Images に 3 つ', txt()[-900:])
C('[data-sub="swup"]'); C('[data-tab="mgr"]'); sel('MANAGER'); C('[data-a="sfwDlg"][data-o="install"]'); shot('mgr_dlg')
pg.locator('#sdmWin [data-form="sfwdlg"] select').select_option('20.15.1'); C('[data-a="sfwGo"]'); adv(7000); shot('mgr_installed')
sel('MANAGER'); dlg('activate', '20.15.1'); adv(2000); pg.wait_for_timeout(200)
h.ok(not pg.locator('#sdmWin').is_visible(), 'Manager の Activate で GUI が切れる', '')
adv(14000); login(); C('[data-top="maint"]'); C('[data-sub="swup"]'); C('[data-tab="mgr"]'); shot('mgr_after'); h.ok('20.15.1' in txt(), 'Manager は 20.15.1', txt()[-900:])
sel('MANAGER'); dlg('setdef', '20.15.1'); shot('mgr_default')
C('[data-tab="ctl"]'); sel('VALIDATOR'); dlg('install', '20.15.1', True); adv(3000); shot('val_progress'); adv(17000); sel('VALIDATOR'); dlg('setdef', '20.15.1')
sel('CONTROLLER'); dlg('install', '20.15.1', True); adv(20000); sel('CONTROLLER'); dlg('setdef', '20.15.1'); shot('ctl_done')
C('[data-tab="edge"]'); shot('edge_tab'); sel('BR2-ED'); C('[data-a="sfwDlg"][data-o="install"]'); shot('edge_dlg')
pg.locator('#sdmWin [data-form="sfwdlg"] [data-k="act"]').check(); C('[data-a="sfwGo"]'); adv(9000); shot('edge_boot'); adv(14000); shot('edge_done')
t = txt(); h.ok('17.15.01a' in t and 'Success' in t, 'BR2-ED の Activate and Reboot が Success', t[-1500:])
C('[data-a="sfwLog"]'); shot('edge_log'); h.ok('Signature verification' in txt(), 'Tasks の Log', txt()[-1200:])
C('[data-top="monitor"]'); C('[data-sub="devices"]'); shot('monitor_devices'); h.ok('17.15.01a' in txt() and '20.15.1' in txt(), 'Monitor › Devices に新しい版', txt()[-1200:])
print('pageerrors', h.errors[:5]); h.ok(not h.errors, 'ページのエラーが無い', '\n'.join(h.errors[:5]))
h.done()
