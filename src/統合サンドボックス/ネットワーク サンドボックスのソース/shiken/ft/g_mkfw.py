"""Meraki の Firmware upgrades の画面をクリックで通す。スクリーンショットは out/mkfw/shots"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
SH = '/home/claude/lab/out/mkfw/shots'
for f in os.listdir(SH): os.remove(os.path.join(SH, f))
h = H(); pg = h.pg; pg.set_viewport_size({'width': 1280, 'height': 900})
h.tpl('odai3007')
h.js("(function(){ App.sel=__T.dev('MERAKI').id; setSideTab('dev'); openSide(true); renderCanvas(); renderDevPane(); return 1; })()"); pg.wait_for_timeout(200)
n = [0]
def shot(nm): n[0] += 1; pg.screenshot(path='%s/%02d_%s.png' % (SH, n[0], nm), full_page=True)
def C(sel, i=0): pg.locator(sel).nth(i).click(); pg.wait_for_timeout(150)
def txt(): return pg.locator('#paneDev').inner_text()
C('[data-mkt="fwup"]'); shot('overview'); h.ok('Upgrade available' in txt(), 'Overview に Upgrade available', txt()[-800:])
C('[data-mk="fwuSub"][data-v="win"]'); pg.locator('#mkfWd_Osaka-Branch').select_option('Sun'); pg.locator('#mkfWt_Osaka-Branch').select_option('03:00'); C('[data-mk="fwuWinSave"][data-v="Osaka-Branch"]'); shot('window')
C('[data-mk="fwuSub"][data-v="sch"]'); pg.locator('.mkfNet[value="Osaka-Branch"]').check(); C('[data-mk="fwuNets"]'); shot('schedule')
pg.locator('[name="mkfTo"][value="MX 18.107.8"]').check(); C('[data-mk="fwuSchedule"]')
C('[data-mk="fwuSub"][data-v="chg"]'); shot('changes'); h.ok('Scheduled' in txt(), 'Scheduled changes に予定', txt()[-800:])
C('[data-mk="fwuSkip"]'); pg.wait_for_timeout(1500); shot('rebooting')
h.js("(function(){ MKF_SKEW+=10000; App.net.mkfTick(); renderDevPane(); return 1; })()"); pg.wait_for_timeout(300); shot('done'); h.ok('Completed' in txt(), '更新が Completed', txt()[-800:])
C('[data-mk="fwuSub"][data-v="rb"]'); shot('rollbacks'); h.ok('Rollback' in txt(), 'Rollbacks に Rollback ボタン', txt()[-600:])
print('pageerrors', h.errors[:5]); h.ok(not h.errors, 'ページのエラーが無い', '\n'.join(h.errors[:5]))
h.done()
