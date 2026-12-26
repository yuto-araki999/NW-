"""Catalyst Center の SWIM の画面を、実際のクリックで通す。スクリーンショットは out/swim/shots"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
SH = '/home/claude/lab/out/swim/shots'
for f in os.listdir(SH): os.remove(os.path.join(SH, f))
h = H(); pg = h.pg; pg.set_viewport_size({'width': 1280, 'height': 860})
h.tpl('odai3003')
h.js("(function(){ ccOpen(__T.dev('CATC1').id); return 1; })()"); pg.wait_for_timeout(200)
n = [0]
def shot(nm): n[0] += 1; pg.screenshot(path='%s/%02d_%s.png' % (SH, n[0], nm))
def C(sel, i=0): pg.locator('#ccWin ' + sel).nth(i).click(); pg.wait_for_timeout(150)
def adv(ms):
    for _ in range(ms // 1000): h.js("(function(){ SW_SKEW+=1000; App.net.swTick(); ccRender(); return 1; })()")
def txt(): return pg.locator('#ccWin').inner_text()
pg.locator('#ccWin [data-form="login"] [data-k="p"]').fill('Minato#Cc2026'); C('[data-a="login"]')
C('[data-sub="images"]'); shot('repo_empty'); h.ok('Image Repository' in txt(), 'Design › Image Repository が開く', txt()[:300])
for i in range(2):
    C('[data-a="swImpForm"]')
    if i == 0: shot('import_form')
    pg.locator('#ccWin [name="swpc"]').nth(i).check(); C('[data-a="swImport"]')
adv(4000); shot('imported'); t = txt()
h.ok(t.count('Imported') >= 2 and '8f7a1c0d5e2b9a64c3f18e7d0b5a2c91' in t, 'Imported Images に 2 つ', t[-900:])
pg.locator('#ccWin [data-form="swas_cat9k_iosxe.17.12.01.SPA.bin"] select').select_option('9300'); C('[data-a="swAssign"][data-o="cat9k_iosxe.17.12.01.SPA.bin"]')
pg.locator('#ccWin [data-form="swas_cat9k_lite_iosxe.17.12.01.SPA.bin"] select').select_option('9200'); C('[data-a="swAssign"][data-o="cat9k_lite_iosxe.17.12.01.SPA.bin"]')
C('[data-a="swGolden"][data-o="cat9k_iosxe.17.12.01.SPA.bin"]'); C('[data-a="swGolden"][data-o="cat9k_lite_iosxe.17.12.01.SPA.bin"]'); shot('golden')
h.ok(txt().count('★') == 2, '2 つとも golden（★）', txt()[-900:])
C('[data-top="provision"]'); C('[data-sub="inv"]'); shot('inv_default'); h.ok('Focus' in txt(), 'Inventory に Focus', txt()[:500])
C('[data-tab="sw"]'); shot('inv_sw'); t = txt(); h.ok(t.count('Outdated') >= 4, 'Software Images で 4 台が Outdated', t[-1200:])
C('[data-a="swRdShow"][data-o="acc1"]'); shot('ready_acc1'); h.ok('Flash check' in txt() and 'Startup config check' in txt(), '準備の確認の中身が出る', txt()[-1500:])
for d in ['acc1', 'acc2', 'acc3']: pg.locator('#ccWin [data-k="dev"][value="%s"]' % d).check()
C('[data-a="swWz"]'); shot('wz0')
for st in range(5):
    if st == 3: pg.locator('#ccWin [name="sword"][value="sequential"]').check()
    C('[data-a="swzNext"]'); shot('wz%d' % (st + 1))
C('[data-a="swzSubmit"]'); adv(3000); shot('status_dist')
adv(4000); shot('status_act')
adv(30000); shot('status_done'); t = txt(); h.ok(t.count('Activation Success') >= 4, 'Image Update Status で 3 台とも Activation Success', t[-1200:])
C('[data-a="swLog"]', 1); shot('details'); h.ok('install_add_activate_commit' in txt(), 'See Details に install の出力', txt()[-1500:])
C('[data-tab="sw"]'); shot('inv_after'); t = txt(); h.ok(t.count('（golden）') >= 3, 'Inventory で 3 台が golden の版', t[-1200:])
print('pageerrors', h.errors[:5]); h.ok(not h.errors, 'ページのエラーが無い', '\n'.join(h.errors[:5]))
h.done()
