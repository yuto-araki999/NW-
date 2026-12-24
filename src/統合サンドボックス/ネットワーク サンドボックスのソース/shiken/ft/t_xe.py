"""お題 223・224「IOS XE のバージョンアップ」：解答例の手順を流し、結果を out/xe/t_xe_NNN.txt に出す。
   python3 t_xe.py [224 225-1 ...]"""
import sys, re, os; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/xe'; os.makedirs(OUT, exist_ok=True)
EN = 'Minato#En4ble'; ADM = 'Minato#Adm1n'
IMG = 'cat9k_iosxe.17.12.01.SPA.bin'; LIMG = 'cat9k_lite_iosxe.17.12.01.SPA.bin'; MD5 = '8f7a1c0d5e2b9a64c3f18e7d0b5a2c91'; LMD5 = '3c9e0a7b41d2f58e6a0b7c3d9e1f2a48'
SRV = '10.224.100.10'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def D(t, d, c, a=None):
    m = h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
    return L(t, h.run(d, ['', 'enable'] + c, ([] if m == 'P' else [EN]) + (a or [])))
def CF(t, d, lines): return D(t, d, ['configure terminal'] + lines + ['end'])
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_xe_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def ver_rows(o):
    return re.findall(r'^[* ]\s*(\d)\s+\d+\s+(\S+)\s+(\S+)\s+(\S+)\s+(INSTALL|BUNDLE)', o, re.M)
def free(o):
    m = re.search(r'bytes total \((\d+) bytes free\)', o); return int(m.group(1)) if m else -1
only = sys.argv[1:]
def want(k): return not only or k in only


if want('224'):
    h.tpl('odai224')
    # ① 事前確認
    o = D('224 事前確認 ACC-SW1', 'ACC-SW1', ['show version', 'show switch', 'show install summary', 'show boot', 'dir flash:'])
    r = ver_rows(o)
    h.ok(len(r) == 2 and all(x[2] == '17.06.04' and x[4] == 'INSTALL' for x in r) and 'IMG   C    17.06.04' in o and 'BOOT variable = flash:packages.conf;' in o and free(o) > 2 * 601216545,
         '224 事前確認：ACC-SW1 は 2 台とも 17.06.04・INSTALL、BOOT 変数は packages.conf、空きは .bin の 2 倍より多い')
    o2 = D('224 事前確認 ACC-SW2', 'ACC-SW2', ['show version | include image|BUNDLE|INSTALL', 'show boot', 'show running-config | include boot system'])
    h.ok('System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"' in o2 and 'BUNDLE' in o2 and 'boot system flash:cat9k_iosxe.17.06.04.SPA.bin' in o2, '224 事前確認：ACC-SW2 は BUNDLE モード（.bin で起動、boot system あり）')
    p = P('224 前 PC1・PC2', 'PC1', ['ping 10.224.100.10']); p2 = P('224 前 PC2', 'PC2', ['ping 10.224.10.1'])
    h.ok('Reply from 10.224.100.10' in p and 'Reply from 10.224.10.1' in p2, '224 事前確認：PC1・PC2（2 号機）から通信できる')
    # ② イメージのコピーと MD5
    o = D('224 copy ACC-SW1', 'ACC-SW1', ['copy tftp://%s/%s flash:' % (SRV, IMG)], [''])
    h.ok('[OK - 601216545 bytes]' in o and '601216545 bytes copied in' in o, '224 copy tftp:// で 601216545 バイトが入る')
    o = D('224 verify', 'ACC-SW1', ['dir flash:*.bin', 'verify /md5 flash:%s %s' % (IMG, MD5)])
    h.ok('601216545' in o and 'Verified (flash:%s) = %s' % (IMG, MD5) in o, '224 verify /md5：Cisco の値と同じ（Verified）')
    # ③ install add … activate commit（2 台とも再起動）
    o = D('224 install ACC-SW1', 'ACC-SW1', ['install add file flash:%s activate commit' % IMG], ['y'])
    h.ok('Copying flash:%s from Switch 1 to Switch 1 2' % IMG in o and 'Add: Passed on [1 2]' in o and 'Activate: Passed on [1 2]' in o and 'Commit: Passed on [1 2]' in o and 'SUCCESS: install_add_activate_commit' in o and 'Chassis 1 reloading, reason - Reload command' in o,
         '224 install add … activate commit：2 号機にもコピー、Add・Activate・Commit が両方で Passed、再起動')
    # ④ 事後確認
    o = D('224 事後確認 ACC-SW1', 'ACC-SW1', ['show version', 'show install summary', 'show boot', 'dir flash:*.conf'])
    r = ver_rows(o)
    h.ok(len(r) == 2 and all(x[2] == '17.12.01' and x[4] == 'INSTALL' for x in r) and 'IMG   C    17.12.01' in o and 'Auto abort timer: inactive' in o and '17.12.1r' in o and 'Last reload reason: Image Install' in o and 'cat9k_iosxe.17.12.01.SPA.conf' in o,
         '224 事後確認：2 台とも 17.12.01・INSTALL、C（コミット済み）、ROMMON も 17.12.1r')
    p = P('224 後 PC1', 'PC1', ['ping 10.224.100.10']); p2 = P('224 後 PC2', 'PC2', ['ping 10.224.100.10'])
    h.ok('Reply from 10.224.100.10' in p and 'Reply from 10.224.100.10' in p2, '224 事後確認：PC1・PC2 から通信できる')
    sh = P('224 後 SSH', 'PC1', ['ssh -l netadmin 10.224.99.11', 'show version | include Version 17', 'exit'], [ADM])
    h.ok('ACC-SW1#' in sh and 'Version 17.12.01' in sh, '224 事後確認：設定は残っている（SSH で入れる）')
    # ⑤ 片づけ
    o0 = D('224 片づけ前', 'ACC-SW1', ['dir flash: | include bytes'])
    o = D('224 install remove inactive', 'ACC-SW1', ['install remove inactive', 'dir flash:'], ['y'])
    h.ok('[R0]: /flash/cat9k_iosxe.17.12.01.SPA.bin' in o and '[R1]: /flash/cat9k-rpbase.17.06.04.SPA.pkg' in o and 'File is in use, will not delete.' in o and 'SUCCESS: install_remove' in o and '17.06.04' not in o.split('SUCCESS: install_remove')[-1] and free(o) > free(o0) + 900000000,
         '224 install remove inactive：古い 17.06.04 と .bin を両方の台から消し、空きが増える')
    # ACC-SW2：BUNDLE → INSTALL
    o = D('224 ACC-SW2 BUNDLE で 3 段階', 'ACC-SW2', ['copy tftp://%s/%s flash:' % (SRV, IMG), 'install add file flash:%s' % IMG], [''])
    h.ok('ERROR: install_add: Booted in bundle mode. For Bundle-to-Install mode conversion, please use one-shot CLI - install add file <> activate commit' in o and 'FAILED: install_add exit(1)' in o, '224 ACC-SW2：BUNDLE モードで install add だけを実行すると Booted in bundle mode')
    o = CF('224 ACC-SW2 boot を packages.conf だけに', 'ACC-SW2', ['no boot system', 'boot system flash:packages.conf', 'no boot manual'])
    o = D('224 ACC-SW2 boot の確認と保存', 'ACC-SW2', ['write memory', 'show boot', 'verify /md5 flash:%s %s' % (IMG, MD5)])
    h.ok('BOOT variable = flash:packages.conf;' in o and 'cat9k_iosxe.17.06.04.SPA.bin;' not in o and 'Verified' in o, '224 ACC-SW2：BOOT 変数を packages.conf だけにして保存、イメージを入れて MD5 も確認')
    o = D('224 ACC-SW2 install', 'ACC-SW2', ['install add file flash:%s activate commit' % IMG], ['y'])
    o = D('224 ACC-SW2 事後', 'ACC-SW2', ['show version | include image|INSTALL|BUNDLE|Version 17', 'show install summary', 'show running-config | include boot system'])
    h.ok('System image file is "flash:packages.conf"' in o and re.search(r'17\.12\.01\s+CAT9K_IOSXE\s+INSTALL', o) and 'IMG   C    17.12.01' in o and 'boot system flash:packages.conf' in o, '224 ACC-SW2：INSTALL モードの 17.12.01 になった')
    p = P('224 ACC-SW2 後 PC3', 'PC3', ['ping 10.224.100.10'])
    h.ok('Reply from 10.224.100.10' in p, '224 ACC-SW2：PC3 から通信できる')
    # ACC-SW3（9200L）：軽い版のイメージ
    o = D('224 ACC-SW3 違うイメージ', 'ACC-SW3', ['copy tftp://%s/%s flash:' % (SRV, IMG), 'install add file flash:%s activate commit' % IMG], [''])
    h.ok('is corrupt or is not a valid package' in o, '224 ACC-SW3：9300 のイメージは 9200L には入らない（is not a valid package）')
    o = D('224 ACC-SW3 片づけてから', 'ACC-SW3', ['delete flash:%s' % IMG, 'copy tftp://%s/%s flash:' % (SRV, LIMG), 'verify /md5 flash:%s %s' % (LIMG, LMD5), 'install add file flash:%s activate commit' % LIMG], ['', '', '', 'y'])
    o = D('224 ACC-SW3 事後', 'ACC-SW3', ['show version | include Version 17|LITE|INSTALL'])
    h.ok(re.search(r'17\.12\.01\s+CAT9K_LITE_IOSXE\s+INSTALL', o) and 'Version 17.12.1' in o, '224 ACC-SW3：17.12.01（CAT9K_LITE_IOSXE・INSTALL）')
    # 3 段階（add → activate → commit）と取り消し：CORE-SW で
    o = D('224 3 段階 add', 'CORE-SW', ['copy tftp://%s/%s flash:' % (SRV, IMG), 'install add file flash:%s' % IMG, 'show install summary'], [''])
    h.ok('SUCCESS: install_add' in o and 'IMG   I    17.12.01' in o, '224 3 段階：install add だけでは I（Inactive）')
    o = D('224 3 段階 activate', 'CORE-SW', ['install activate'], ['y'])
    o = D('224 3 段階 後', 'CORE-SW', ['show install summary', 'show version | include Version 17'])
    h.ok('IMG   U    17.12.01' in o and 'Auto abort timer: active on install_activate, time before rollback - 01:5' in o and 'Version 17.12.01' in o, '224 3 段階：activate で再起動して U（未コミット）、タイマー 2 時間')
    o = D('224 3 段階 abort', 'CORE-SW', ['install abort'], ['y'])
    o = D('224 3 段階 abort 後', 'CORE-SW', ['show install summary', 'show version | include Version 17|reason'])
    h.ok('IMG   C    17.06.04' in o and 'IMG   I    17.12.01' in o and 'Version 17.06.04' in o and 'Image Install Abort' in o, '224 3 段階：commit 前なら install abort で元の版に戻せる')
    o = D('224 3 段階 もう一度', 'CORE-SW', ['install activate auto-abort-timer 30'], ['y'])
    o = D('224 3 段階 commit', 'CORE-SW', ['show install summary', 'install commit', 'show install summary'])
    h.ok('time before rollback - 00:' in o and 'SUCCESS: install_commit' in o and 'IMG   C    17.12.01' in o and o.rstrip().endswith('--------------------------------------------------------------------------------') and o.count('Auto abort timer: inactive') >= 1, '224 3 段階：commit でタイマーが止まり C になる')
    save('224')

if want('225-1'):
    h.tpl('ts225_1')
    o = D('225-1 再現', 'ACC-SW1', ['ping 10.224.100.10', 'copy tftp://%s/%s flash:' % (SRV, IMG)], [''])
    h.ok('!!!!' in o and '%%Error opening tftp://%s/%s (Timed out)' % (SRV, IMG) in o, '225-1 再現：ping は通るが copy は Timed out')
    o = D('225-1 調査', 'CORE-SW', ['show ip interface Vlan100 | include access list', 'show access-lists SRV-PROTECT'])
    h.ok('Outgoing access list is SRV-PROTECT' in o and 'deny ip any any' in o, '225-1 調査：Vlan100 の外向きに SRV-PROTECT（UDP は最後の deny に当たる）')
    o = CF('225-1 直す', 'CORE-SW', ['ip access-list extended SRV-PROTECT', ' 35 permit udp 10.224.99.0 0.0.0.255 host 10.224.100.10'])
    o = D('225-1 保存', 'CORE-SW', ['write memory', 'show access-lists SRV-PROTECT'])
    o = D('225-1 確認', 'ACC-SW1', ['copy tftp://%s/%s flash:' % (SRV, IMG), 'verify /md5 flash:%s %s' % (IMG, MD5)], [''])
    h.ok('[OK - 601216545 bytes]' in o and 'Verified' in o, '225-1 直したあと：管理 VLAN から TFTP（UDP）を通すとコピーできる')
    save('225-1')

if want('225-2'):
    h.tpl('ts225_2')
    o = D('225-2 再現', 'ACC-SW3', ['dir flash:', 'copy tftp://%s/%s flash:' % (SRV, LIMG)], [''])
    h.ok('(No space left on device)' in o and 'cat9k_lite-rpbase.17.03.03.SPA.pkg' in o and 'cat9k_lite_iosxe.17.06.04.SPA.bin' in o and free(o) < 483417231, '225-2 再現：空きが足りず No space left on device、17.3 の .pkg と 17.6 の .bin が残っている')
    o = D('225-2 install remove inactive', 'ACC-SW3', ['show install summary', 'install remove inactive', 'dir flash: | include bytes'], ['y'])
    h.ok('/flash/cat9k_lite-rpbase.17.06.04.SPA.pkg File is in use, will not delete.' in o and 'Deleting file /flash/cat9k_lite-rpbase.17.03.03.SPA.pkg ... done.' in o and free(o) > 1200000000, '225-2 直す：install remove inactive で使っていない 17.3 と .bin を消す（使っているものは残る）')
    o = D('225-2 確認', 'ACC-SW3', ['copy tftp://%s/%s flash:' % (SRV, LIMG), 'verify /md5 flash:%s %s' % (LIMG, LMD5), 'install add file flash:%s activate commit' % LIMG], ['', 'y'])
    o = D('225-2 確認 後', 'ACC-SW3', ['show version | include Version 17|INSTALL'])
    h.ok(re.search(r'17\.12\.01\s+CAT9K_LITE_IOSXE\s+INSTALL', o), '225-2 直したあと：17.12.01 にあがる')
    save('225-2')

if want('225-3'):
    h.tpl('ts225_3')
    o = D('225-3 調査', 'ACC-SW1', ['show version | include Version 17|reason|BOOTLDR|uptime is', 'show install summary', 'show logging | include INSTALL'])
    h.ok('Last reload reason: Image Install Abort' in o and 'IMG   I    17.12.01' in o and 'IMG   C    17.06.04' in o and 'Install auto abort timer expired: initiating abort' in o and '17.12.1r' in o, '225-3 調査：Image Install Abort、17.12.01 は I、ログに auto abort timer expired')
    o = D('225-3 同じコマンドではやり直せない', 'ACC-SW1', ['install add file flash:%s activate commit' % IMG])
    h.ok('Super package already added' in o, '225-3：もう一度 install add すると Super package already added')
    o = D('225-3 直す activate', 'ACC-SW1', ['install activate'], ['y'])
    o = D('225-3 直す commit', 'ACC-SW1', ['show install summary', 'install commit', 'show install summary', 'show version | include Version 17'])
    h.ok('IMG   U    17.12.01' in o and 'SUCCESS: install_commit' in o and 'IMG   C    17.12.01' in o and 'Version 17.12.01' in o, '225-3 直す：install activate → 再起動 → install commit で C になる')
    h.js("(function(){ const X=__T.dev('ACC-SW1').xe; return X.timer; })()")
    save('225-3')
    # タイマーが切れたときの動き（commit しないまま）
    h.tpl('ts225_3')
    D('225-3b activate', 'ACC-SW1', ['install activate'], ['y'])
    h.js("(function(){ __T.dev('ACC-SW1').xe.timer.exp=Date.now()-1; return 1; })()")
    o = D('225-3b タイマー切れ', 'ACC-SW1', ['show clock'])
    o = D('225-3b 後', 'ACC-SW1', ['show version | include Version 17|reason', 'show install summary'])
    h.ok('Version 17.06.04' in o and 'Image Install Abort' in o and 'IMG   I    17.12.01' in o, '225-3b：commit しないままタイマーが切れると元の版に戻る（再現）')
    save('225-3b')

if want('225-4'):
    h.tpl('ts225_4')
    o = D('225-4 調査', 'ACC-SW2', ['show version | include image|BUNDLE|INSTALL', 'show boot', 'show running-config | include boot system', 'dir flash:*.bin'])
    h.ok('System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"' in o and 'BOOT variable = flash:cat9k_iosxe.17.06.04.SPA.bin;flash:cat9k_iosxe.17.12.01.SPA.bin;' in o and o.count('boot system flash:') >= 2, '225-4 調査：BOOT 変数の先頭が古い .bin のまま（後ろに足しただけ）')
    o = CF('225-4 直す', 'ACC-SW2', ['no boot system', 'boot system flash:packages.conf'])
    o = D('225-4 install', 'ACC-SW2', ['write memory', 'show boot | include BOOT', 'install add file flash:%s activate commit' % IMG], ['y'])
    o = D('225-4 確認', 'ACC-SW2', ['show version | include image|INSTALL|BUNDLE'])
    h.ok('System image file is "flash:packages.conf"' in o and re.search(r'17\.12\.01\s+CAT9K_IOSXE\s+INSTALL', o), '225-4 直す（おすすめ）：boot を packages.conf だけにして install → INSTALL モードの 17.12.01')
    save('225-4')
    h.tpl('ts225_4')
    o = CF('225-4b BUNDLE のまま直す', 'ACC-SW2', ['no boot system', 'boot system flash:%s' % IMG])
    o = D('225-4b reload', 'ACC-SW2', ['write memory', 'reload'], ['', 'y'])
    o = D('225-4b 確認', 'ACC-SW2', ['show version | include image|INSTALL|BUNDLE'])
    h.ok('System image file is "flash:%s"' % IMG in o and re.search(r'17\.12\.01\s+CAT9K_IOSXE\s+BUNDLE', o), '225-4b BUNDLE のまま：boot を新しい .bin だけにして reload でも 17.12.01（BUNDLE）')
    save('225-4b')

if want('225-5'):
    h.tpl('ts225_5')
    o = D('225-5 再現', 'ACC-SW1', ['install add file flash:%s activate commit' % IMG])
    h.ok('is corrupt or is not a valid package' in o, '225-5 再現：is corrupt or is not a valid package')
    o = D('225-5 調査', 'ACC-SW1', ['dir flash:*.bin', 'verify /md5 flash:%s %s' % (IMG, MD5), 'dir usbflash0:'])
    h.ok('601142817' in o and '%%Error verifying flash:%s' % IMG in o and 'Submitted signature = %s' % MD5 in o and '601216545' in o, '225-5 調査：大きさが足りない（601142817）、MD5 が合わない。USB には正しい大きさのもの')
    o = D('225-5 直す', 'ACC-SW1', ['delete flash:%s' % IMG, 'copy usbflash0:%s flash:' % IMG, 'verify /md5 flash:%s %s' % (IMG, MD5), 'install add file flash:%s activate commit' % IMG], ['', '', '', 'y'])
    h.ok('Verified (flash:%s) = %s' % (IMG, MD5) in o and 'SUCCESS: install_add_activate_commit' in o, '225-5 直す：消して USB から入れ直し、MD5 が合ってから install')
    o = D('225-5 確認', 'ACC-SW1', ['show version | include Version 17|INSTALL'])
    h.ok('Version 17.12.01' in o, '225-5 直したあと：17.12.01 にあがる')
    save('225-5')

h.done()
