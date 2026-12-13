"""V12：お題タブの「未設定・配線済み」の札と「配線なしで開く」"""
import sys; sys.path.insert(0, '.')
from ftlib import *
h = H()
pg = h.pg
h.js("(function(){ App.tplCat='odai'; openCfgDlg(); return 1; })()")
pg.wait_for_timeout(300)
info = h.js("JSON.stringify({bar:!!document.getElementById('odaiWire')&&!document.getElementById('odaiWire').hidden, badge:document.querySelectorAll('#tplList .odw').length, txt:(document.getElementById('odaiWire')||{}).textContent||''})")
print(info); h.ok('"bar":true' in info and '"badge":0' not in info, 'お題タブに説明の帯と「未設定・配線済み」の札')
pg.check('#odaiNoWire'); pg.wait_for_timeout(100)
h.js("(function(){ closeCfgDlg(true); openTemplate('odai1'); return 1; })()"); pg.wait_for_timeout(300)
r = h.js("JSON.stringify({links:App.net.data.links.length, devs:App.net.data.devs.length, name:App.cur.name})")
print(r); h.ok('"links":0' in r and '配線なし' in r, '配線なしで開くと機器だけ（配線 0 本）')
h.js("(function(){ localStorage.setItem('sbx-odai-nowire','0'); openTemplate('odai1'); return 1; })()"); pg.wait_for_timeout(300)
r2 = h.js("JSON.stringify({links:App.net.data.links.length, name:App.cur.name})")
print(r2); h.ok('"links":0' not in r2 and '配置のみ' in r2, 'チェックを外すと今までどおり配線済み')
