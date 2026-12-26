"""試験項目一覧_バージョンアップ.xlsx に、ファーム更新のお題 225〜234 のシートを足す（12/26 V36）。
   元はいまの正本（お題 223・224 のシート）。期待結果は shiken/ft/t_acifw.py・t_swim.py・t_sdwfw.py・t_mkfw.py・t_nxfw.py で流した出力から"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_バージョンアップ.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v36/試験項目一覧_バージョンアップ.xlsx'
S = {}
S[225] = ('ACI のファームウェアを更新する（APIC とスイッチ・更新グループ）', [
 ('正常系', '事前確認', 'System › Faults、Admin › Firmware › Dashboard、USER-PC で curl http://10.20.110.11、CORE-RT で show ip ospf neighbor', 'critical・major の障害がない。APIC1 は apic-6.0(3e)、スイッチ 6 台は n9000-16.0(3e)・Active。<title>WEB1</title> が返る。10.20.254.103 と 10.20.254.104 が FULL'),
 ('正常系', 'バックアップ', 'Admin › Import/Export › Export Policies › Configuration（Name BEFORE-UPGRADE、Format JSON、Snapshot）→ Submit', 'Success、ce2_BEFORE-UPGRADE-（日時）.tar.gz'),
 ('正常系', 'イメージの取り込みと MD5', 'Admin › Firmware › Images › Add Firmware to APIC で aci-apic-dk9.6.0.9e.iso と aci-n9000-dk9.16.0.9e.bin を入れる', '2 つとも Downloaded。MD5 は 4f1c9a2e7b3d5a60c8e1f2a9b7d4c613（controller・6.0(9e)）と 9a7e2c41d0b6f35e8c1a4d27b9e0f5c8（switch・16.0(9e)）'),
 ('正常系', 'APIC の更新', 'Controllers › Setup Update → aci-apic-dk9.6.0.9e → Validation → Begin Install', 'Validation に ✖ がない。Upgrade Status が Completed、Current Version が 6.0(9e)'),
 ('正常系', 'APIC の更新中の通信', '（APIC の再起動中に）USER-PC で curl http://10.20.110.11', '<title>WEB1</title> が返る（APIC はデータの通り道ではない）'),
 ('正常系', '更新グループと Begin Download', 'Switches › Setup Update で ODD（101・103・201）と EVEN（102・104・202）を aci-n9000-dk9.16.0.9e で作り、Begin Download', 'Validation に ✖ がない。2 つとも Overall Status が Ready to Install（まだ再起動しない）'),
 ('正常系', 'ODD のインストール', 'ODD で Begin Install。再起動中に USER-PC で curl http://10.20.110.11・http://10.20.110.12、CORE-RT で show ip ospf neighbor', '3 台が Upgrading → Rebooting。WEB1・WEB2 が返る。OSPF は 10.20.254.104 だけ FULL（LEAF103 は再起動中）'),
 ('正常系', 'EVEN のインストール', 'ODD が Completed になってから EVEN で Begin Install。再起動中に USER-PC で curl http://10.20.110.11', '<title>WEB1</title> が返る。EVEN も Completed'),
 ('正常系', '事後確認', 'Admin › Firmware › Dashboard、leaf104# show version、CORE-RT で show ip ospf neighbor', 'APIC1 は apic-6.0(9e)、6 台は n9000-16.0(9e)・Active。NXOS: version n9000-16.0(9e)、NXOS image file is: bootflash:///aci-n9000-dk9.16.0.9e.bin。OSPF は 2 つとも FULL'),
 ('故障試験', 'イメージがないまま APIC の更新', '（イメージを入れる前に）Controllers › Setup Update', 'Validation に ✖ が出て、Begin Install に進めない'),
 ('故障試験', 'APIC より先にスイッチ', '（APIC が 6.0(3e) のまま）Switches › Setup Update で 16.0(9e) のグループを作る', 'Validation に ✖（APIC との組み合わせ）'),
 ('故障試験', '全部を 1 つのグループにする', 'ALL（101〜104・201・202）で Begin Install → USER-PC で curl http://10.20.110.11', 'Validation は止めない（ℹ「vPC のペア（101・102）が同じグループにあります。APIC は 1 台ずつ更新します」だけ）。curl: (28) Failed to connect to 10.20.110.11 port 80 after 21046 ms: Timed out'),
])
S[226] = ('障害対応 ACI のファームウェア更新のトラブル', [
 ('復旧確認', '226-1 スイッチのイメージの取り込みが Failed になる', 'D:\\ACI\\images\\aci-n9000-dk9.16.0.9e.bin（2.25 GB）を取り込むと Downloaded、MD5 が 9a7e2c41d0b6f35e8c1a4d27b9e0f5c8'),
 ('復旧確認', '226-2 EVEN の更新グループが Validation で止まる', 'leaf102 を Commission して Maintenance Mode が Normal。LEAF101 の show vpc で peer adjacency formed ok。EVEN の Validation に ✖ がない'),
 ('復旧確認', '226-3 どの更新グループも Validation で止まる', 'APIC を 6.0(9e) にして Controllers が Completed。そのあと ODD・EVEN の Validation に ✖ がない'),
 ('復旧確認', '226-4 EVEN を入れる前に、グループの分け方を確かめる', 'EVEN を消して EVEN-A（102・103）と EVEN-B（104・202）に分ける。どちらの再起動中も USER-PC から Web が見え、3 つとも Completed'),
 ('復旧確認', '226-5 APIC の更新の Validation に ⚠ が 2 つ出る', 'LEAF104 の e1/49・e1/50 をつなぎ直し、CORE-RT の OSPF が 2 つとも FULL。バックアップを取ると Validation の ⚠ が消える'),
])
S[227] = ('Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update）', [
 ('正常系', '事前確認', 'ACC-SW1〜3 で show version | include Cisco IOS XE Software|System image|INSTALL、Provision › Inventory', 'Version 17.06.04、System image file is "flash:packages.conf"、INSTALL（ACC-SW3 は C9200L-24T-4G・CAT9K_LITE_IOSXE）。4 台とも Reachable・Managed'),
 ('正常系', 'イメージの取り込み', 'Design › Image Repository › Import Image で cat9k_iosxe.17.12.01.SPA.bin と cat9k_lite_iosxe.17.12.01.SPA.bin', '2 つとも Imported。MD5 は 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91 と 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48（Cisco の値と同じ）'),
 ('正常系', 'Assign と golden', '9300 用を Cisco Catalyst 9300 Series Switches、9200 用を Cisco Catalyst 9200 Series Switches に Assign して ☆', '2 つのシリーズに golden の 17.12.01。Inventory（Software Images）で 4 台とも Outdated'),
 ('正常系', '準備の確認', 'Focus を Software Images にして、ACC-SW1 の Outdated を押す', '10 項目とも ✔（Flash check：Switch 1：9.03 GB、Switch 2：9.03 GB。Image Compatibility Check：Cisco Catalyst 9300 Series Switches に使えます）'),
 ('正常系', 'Image Update', 'ACC-SW1〜3 で Actions › Software Images › Image Update（Skip Activation なし・Sequential・Distribution Now・Activation After Distribution）→ Submit', '3 台とも Distribution in Progress → Distribution Success。そのあと 1 台ずつ Activation in Progress'),
 ('正常系', '再起動中の通信', 'ACC-SW1 の Activation 中に PC3 から ping 10.227.10.1', '届く（ほかの台は止まらない）'),
 ('正常系', 'See Details', 'Image Update Status で ACC-SW2 の See Details', 'install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit prompt-level none、SUCCESS: install_add_activate_commit、Activation Success：show version で 17.12.01（INSTALL モード）'),
 ('正常系', '事後確認', 'ACC-SW1 で show install summary、ACC-SW3 で show version、Inventory（Software Images）', 'IMG C 17.12.01.0.1452、Auto abort timer: inactive。ACC-SW3 は 17.12.01・CAT9K_LITE_IOSXE・INSTALL。ACC-SW1〜3 は 17.12.01（golden）・Activation Success、CORE-SW だけ Outdated'),
 ('正常系', '事後確認（通信）', 'PC1〜PC4 から ping 10.227.10.1', 'すべて届く'),
 ('故障試験', '9200 用を 9300 に割り当てる', 'cat9k_lite_iosxe.17.12.01.SPA.bin を Cisco Catalyst 9300 Series Switches に Assign', '「（シミュレーター）cat9k_lite_iosxe.17.12.01.SPA.bin は Cisco Catalyst 9300 Series Switches のイメージではありません」で断られる'),
 ('故障試験', 'Assign の前に golden', 'Imported Images のまま ☆ を押す', '「シリーズに割り当てたイメージだけを golden にできます」で断られる'),
])
S[228] = ('障害対応 SWIM のトラブル', [
 ('復旧確認', '228-1 ACC-SW3 だけ Outdated にならない', 'cat9k_lite_iosxe… を Cisco Catalyst 9200 Series Switches に Assign して ☆。ACC-SW3 が Outdated になり、Image Update で選べる'),
 ('復旧確認', '228-2 ACC-SW2 の準備の確認に ✖ が出る', 'ACC-SW2 で write memory。Recheck で Startup config check が ✔'),
 ('復旧確認', '228-3 ACC-SW1 の Flash check に ✖ が出る', 'delete flash-2:cap_gi2-0-1_1217.pcap のあと Recheck で Flash check が ✔'),
 ('復旧確認', '228-4 Image Update は Success なのに版が変わっていない', 'Skip Activation を外してもう一度 Image Update。3 台とも Activation Success、show version が 17.12.01'),
 ('復旧確認', '228-5 ACC-SW1 の Activation が Failed になる', 'ACC-SW1 で install remove inactive（show install summary に I の 17.12.01 がない）。もう一度 Image Update して Activation Success・17.12.01'),
])
S[229] = ('Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge）', [
 ('正常系', '事前確認', 'BR1-ED で show sdwan control connections・show sdwan software、BR1-PC から ping 192.168.10.10', 'vmanage・vsmart が up。17.12.03a が ACTIVE true・DEFAULT true。Reply from 192.168.10.10'),
 ('正常系', 'バックアップ', 'MANAGER# request nms configuration-db backup path /home/admin/db_backup', 'Successfully saved database to /home/admin/db_backup.tar.gz'),
 ('正常系', 'ファイル', 'Maintenance › Software Repository › Add New Software › Manager で 3 つのファイルを Upload', '20.15.1（Manager：vmanage-20.15.1-x86_64.tar.gz）、20.15.1（Validator・Controller：viptela-20.15.1-x86_64.tar.gz）、17.15.01a（C8300・C8200：c8000be-universalk9.17.15.01a.SPA.bin）'),
 ('正常系', 'Manager', 'Software Upgrade › Manager で Upgrade（20.15.1）→ Activate → Set Default Version。再起動中に BR1-PC から ping 192.168.10.10', 'Tasks の Software Install が Success（Installed 20.15.1）。Activate のあと 20.15.1 で起動。再起動中も Reply'),
 ('正常系', 'Validator', 'Controller タブで VALIDATOR を Upgrade（20.15.1、Activate and Reboot）→ Set Default Version', 'Tasks が Success。Current Version・Default Version が 20.15.1'),
 ('正常系', 'Controller の再起動中の通信', 'CONTROLLER も同じようにあげ、再起動中に BR1-PC から ping 192.168.10.10、BR1-ED で show sdwan omp peers', 'Reply from 192.168.10.10。（Controller との接続が切れています。graceful-restart で受け取った経路を保持しています）'),
 ('正常系', 'Controller の版', 'CONTROLLER# show software', '20.15.1 が ACTIVE true・DEFAULT true、20.12.3 が PREVIOUS true'),
 ('正常系', 'WAN Edge（1 台目）', 'BR2-ED を Upgrade（17.15.01a、Activate and Reboot）→ Set Default Version。再起動中に BR1-PC から ping 192.168.10.10', 'Success。再起動中も BR1-PC から Reply（ほかの拠点は止まらない）'),
 ('正常系', '事後確認', 'HUB-ED で show sdwan software・show version | include IOS XE Software、BR1-PC から ping 192.168.10.10', '17.15.01a が ACTIVE true・DEFAULT true。Cisco IOS XE Software, Version 17.15.01a。6 台とも Current・Default が 20.15.1・17.15.01a。Reply'),
 ('正常系', 'Set Default のあとの再起動', 'VALIDATOR を再起動 → show software', '20.15.1 で起動する'),
 ('故障試験', 'コントローラーより先に WAN Edge', '（VALIDATOR・CONTROLLER が 20.12.3 のまま）WAN Edge の Upgrade', '「（シミュレーター）VALIDATOR（20.12.3）・CONTROLLER（20.12.3） より新しい版の WAN Edge は使えません」で止まる'),
 ('故障試験', 'Manager より先に Validator', '（MANAGER が 20.12.3 のまま）VALIDATOR の Upgrade', '「（シミュレーター）Manager（20.12.3）より新しい版にはできません。順番は Manager → Validator → Controller → WAN Edge です」で止まる'),
])
S[230] = ('障害対応 SD-WAN のソフトウェア更新のトラブル', [
 ('復旧確認', '230-1 BR1-ED の Upgrade で 17.15.01a が選べない', 'c8000be-universalk9.17.15.01a.SPA.bin を入れると BR1-ED の Upgrade に 17.15.01a が出る。Success → Set Default Version、show sdwan software で 17.15.01a が ACTIVE・DEFAULT'),
 ('復旧確認', '230-2 VALIDATOR が停電のあと 20.12.3 に戻った', 'VALIDATOR を Activate（20.15.1）→ Set Default Version。show software で 20.15.1 が ACTIVE true・DEFAULT true、再起動しても 20.15.1'),
 ('復旧確認', '230-3 WAN Edge の Upgrade が ✖ で止まる', 'VALIDATOR・CONTROLLER を 20.15.1 にしたあと、BR2-ED の Upgrade が Success'),
 ('復旧確認', '230-4 VALIDATOR の Upgrade が Failure になる', 'request software remove 20.9.4（status remove 20.9.4: successful）。もう一度 Upgrade して Success、Set Default Version で 20.15.1'),
 ('復旧確認', '230-5 BR2-ED が新しい版から元に戻った', 'MANAGER が動いているのを確かめて BR2-ED を Activate（17.15.01a）。Success（CONFIRMED auto）→ Set Default Version。show sdwan software で 17.15.01a が ACTIVE・DEFAULT'),
])
S[231] = ('Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）', [
 ('正常系', '事前確認', 'Firmware upgrades › Overview、PC01 から ping 10.249.10.10', 'Tokyo-HQ・Osaka-Branch の MX が MX 18.107.2（Stable）・Upgrade available、Osaka-Branch の MS が MS 15.21.1（Stable）。Reply'),
 ('正常系', 'Upgrade window', 'Upgrade window で Tokyo-HQ を Sun 02:00、Osaka-Branch を Sun 03:00 にして保存', 'Event log に「Upgrade window を Sun 03:00 にしました」'),
 ('正常系', '支店の MX の予定', 'Schedule Upgrades で Security appliance（MX）・Osaka-Branch・MX 18.107.8（Stable）、時刻は次の Upgrade window', 'Scheduled changes に Osaka-Branch・MX 18.107.2 → MX 18.107.8・2026-12-27 03:00（Sun）・Scheduled'),
 ('正常系', '予定の時刻', '（シミュレーター）「予定の時刻まで時計を進める」→ Event log', 'In progress、BR-MX が Rebooting。Event log に「BR-MX（Q2KN-7MXB-R249）が MX 18.107.8 で起動しました」「Security appliance（MX） が MX 18.107.8 になりました」'),
 ('正常系', '支店の MX のあとの通信', 'PC01 から ping 10.249.10.10', 'Reply（Auto VPN で本社へ）'),
 ('正常系', '本社の MX', 'Tokyo-HQ の MX を MX 18.107.8 に', 'Overview の Tokyo-HQ が MX 18.107.8・Up to date'),
 ('正常系', '支店の MS', 'Osaka-Branch の Switch（MS）を MS 16.9 に', 'BR-MS が MS 16.9・Up to date'),
 ('正常系', '事後確認', 'Overview、Rollbacks、PC01 から ping 10.249.10.10', '3 つとも Up to date（MX 18.107.8・MX 18.107.8・MS 16.9）。Rollbacks に 3 つの更新と Rollback ボタン（14 日以内）。Reply'),
 ('故障試験', '支店の MX の再起動中', '（BR-MX が Rebooting のあいだ）PC01 から ping 10.249.10.10', '届かない（支店の出口が止まっている）。終わると届く'),
])
S[232] = ('障害対応 Meraki のファームウェア更新のトラブル', [
 ('復旧確認', '232-1 支店の MX だけ MX 18.107.8 が選べない', '先に MX 18.107.2 にあげ、終わってから MX 18.107.8。Overview の Osaka-Branch が MX 18.107.8'),
 ('復旧確認', '232-2 Meraki から「水曜 10:00 に支店の MX をあげる」とメールが来た', 'Upgrade window を Sun 03:00 にして、予定を次の window に。Scheduled changes の時刻が日曜 03:00'),
 ('復旧確認', '232-3 支店のスイッチの更新が終わらない', 'BR-MX と BR-MS のケーブルをつなぐと BR-MS がオンラインになり、受け取って MS 16.9'),
 ('復旧確認', '232-4 支店のスイッチが Beta の版になっていた', 'Rollbacks で Reason（Wrong version）を選んで Rollback。BR-MS が MS 15.21.1 に戻る'),
 ('復旧確認', '232-5 支店のスイッチを前の版に戻せない', 'Schedule Upgrades で Stable の MS 16.9 を選んで予定を入れ、BR-MS が MS 16.9'),
])
S[233] = ('Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ）', [
 ('正常系', '事前確認', 'LEAF1 で show version・dir bootflash:、LEAF1・LEAF2 で show vpc、SRV1 から SRV2・SRV3 に ping', 'NXOS: version 10.3(4a)、bootflash:///nxos64-cs.10.3.4a.M.bin。5301229824 bytes free。peer adjacency formed ok、vPC 11 は up・success。ping が届く'),
 ('正常系', 'コピーと MD5', '4 台で copy usb1:nxos64-cs.10.4.4.M.bin bootflash: → show file bootflash:nxos64-cs.10.4.4.M.bin md5sum', 'Copy complete.。6b3e9f0c2a71d58e4c09ab7f13d2e865（Cisco の値と同じ）'),
 ('正常系', '影響', 'show install all impact nxos bootflash:nxos64-cs.10.4.4.M.bin', 'Verifying image … SUCCESS、Verifying image type. SUCCESS。Impact disruptive・Install-type reset。nxos 10.3(4a) → 10.4(4)（Upg-Required yes）、bios no'),
 ('正常系', 'LEAF1', 'LEAF1 で install all nxos bootflash:nxos64-cs.10.4.4.M.bin（y）', 'Setting boot variables. SUCCESS、Performing configuration copy. SUCCESS、Finishing the upgrade, switch will reboot in 10 seconds.'),
 ('正常系', 'LEAF1 の再起動中', 'LEAF2 で show vpc brief、SRV1 から SRV2 に ping', 'peer link is down、vPC role : primary、vPC 11 は up・success。ping が届く'),
 ('正常系', 'LEAF1 のあと', 'LEAF1 で show version・show boot、show vpc', 'NXOS: version 10.4(4)。Current と next reload が nxos64-cs.10.4.4.M.bin。peer adjacency formed ok'),
 ('正常系', 'LEAF2', 'vPC がそろってから LEAF2 で install all。再起動中に SRV1 から SRV2 に ping', 'ping が届く。LEAF2 も 10.4(4)'),
 ('正常系', '事後確認', '4 台で show version・show boot・show install all status、SRV1 から SRV2・SRV3 に ping', 'NXOS: version 10.4(4)、boot が新しいファイル、Install has been successful。ping が届く'),
 ('正常系', 'reload しても新しい版', 'LEAF1 で reload → show version', '10.4(4) で起動する（boot の変数が新しいファイル）'),
 ('故障試験', 'LEAF3 の再起動中', 'LEAF3 で install all。再起動中に SRV1 から SRV2 に ping', '届かない（SRV2 は LEAF3 だけにつながっている）。終わると届く'),
 ('故障試験', 'non-disruptive', 'install all nxos bootflash:nxos64-cs.10.4.4.M.bin non-disruptive', 'Reason に「（シミュレーター）ISSU はまねしていません」と出る'),
])
S[234] = ('障害対応 Nexus の NX-OS の更新のトラブル', [
 ('復旧確認', '234-1 LEAF1 にイメージをコピーできない', 'delete bootflash:nxos.9.3.12.bin と delete bootflash:nxos64-cs.10.2.5.M.bin のあと、copy usb1:nxos64-cs.10.4.4.M.bin bootflash: が Copy complete.'),
 ('復旧確認', '234-2 install all が最初の確認で止まる', 'copy usb1:nxos64-cs.10.4.4.M_1.bin bootflash:nxos64-cs.10.4.4.M.bin、md5sum が 6b3e9f0c2a71d58e4c09ab7f13d2e865。install all で 10.4(4)'),
 ('復旧確認', '234-3 LEAF2 の install all を、いま始めてよいか', 'LEAF1 が 10.4(4) で起動し、LEAF2 の show vpc で peer adjacency formed ok・vPC 11 が success になってから LEAF2 を始めると、SRV1 から SRV2 に届く'),
 ('復旧確認', '234-4 reload したのに版が変わらない', 'install all nxos bootflash:nxos64-cs.10.4.4.M.bin のあと show boot の next reload が新しいファイル、show version が 10.4(4)'),
 ('復旧確認', '234-5 install all が Verifying image type で止まる', 'nxos64-msll.10.4.4.M.bin を消して nxos64-cs.10.4.4.M.bin をコピー、MD5 を比べて install all。10.4(4)'),
])
NOS = sorted(S)
wb = openpyxl.load_workbook(SRC)
m_build, m_ts = wb['お題 223'], wb['お題 224']
def fill(ws, title, note, rows, ts):
    st = [copy.copy(ws.cell(row=5, column=c)._style) for c in range(1, 10)]
    hgt = ws.row_dimensions[5].height
    for mr in list(ws.merged_cells.ranges):
        if mr.min_row >= 5: ws.unmerge_cells(str(mr))
    for r in range(5, ws.max_row + 1):
        for c in range(1, 10): ws.cell(row=r, column=c).value = None
    ws['A1'] = title; ws['A2'] = note
    for i, x in enumerate(rows):
        r = 5 + i
        vals = [i + 1, x[0], x[1], x[2], None] if ts else [i + 1, x[0], x[1], x[2], x[3]]
        for c in range(1, 10):
            cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[c - 1])
            if c <= 5: cell.value = vals[c - 1]
        ws.row_dimensions[r].height = max(hgt or 0, 16 * (1 + max(len(x[2]) // 27, len(x[-1]) // 30))) if not ts else max(hgt or 0, 16 * (1 + len(x[2]) // 45))
        if ts: ws.merge_cells('D%d:E%d' % (r, r))
    n = 4 + len(rows)
    ws.data_validations.dataValidation = []
    dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
    dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
    new = type(ws.conditional_formatting)()
    for rng in (m_ts if ts else m_build).conditional_formatting:
        for rule in rng.rules: new.add('F5:F%d' % n, rule)
    ws.conditional_formatting = new
    ws.auto_filter.ref = 'A4:I%d' % n
def kc(R, k): return sum(1 for x in R if x[0] == k)
NOTE = '黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ'
for no in NOS:
    T, R = S[no]; ts = (no % 2 == 0)
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
# 一覧
L = wb['一覧']
st_d = [copy.copy(L.cell(row=5, column=k)._style) for k in range(1, 15)]
st_t = [copy.copy(L.cell(row=7, column=k)._style) for k in range(1, 15)]
old = [tuple(L.cell(row=r, column=k).value for k in range(1, 8)) for r in (5, 6)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None; L.cell(row=r, column=k).hyperlink = None
data = [old[0], old[1]]
for no in NOS:
    T, R = S[no]
    data.append(('お題 %d' % no, T, '障害対応' if no % 2 == 0 else '構築', kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験'), kc(R, '復旧確認')))
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st_d[k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
    L.cell(row=r, column=1).hyperlink = "#'%s'!A1" % d[0]
    L.cell(row=r, column=13).value = '=H%d-SUM(I%d:L%d)' % (r, r, r); L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
rt = 5 + len(data); last = rt - 1
for k in range(1, 15): L.cell(row=rt, column=k)._style = copy.copy(st_t[k - 1])
L.cell(row=rt, column=1).value = '合計'
for k in range(4, 14):
    col = openpyxl.utils.get_column_letter(k); L.cell(row=rt, column=k).value = '=SUM(%s5:%s%d)' % (col, col, last)
L.cell(row=rt, column=14).value = '=IF(H{0}=0,0,(H{0}-M{0})/H{0})'.format(rt)
# 表紙
c = wb['表紙']
tot = {'正常系': old[0][3] + old[1][3], 'セキュリティ': old[0][4] + old[1][4], '故障試験': old[0][5] + old[1][5], '復旧確認': old[0][6] + old[1][6]}
for no in NOS:
    for k in tot: tot[k] += kc(S[no][1], k)
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（IOS XE のバージョンアップ）': cell.value = '試験項目一覧（バージョンアップ・ファームウェアの更新）'
        elif v == 'IOS XE のバージョンアップ': cell.value = 'IOS XE のバージョンアップ、ACI・Catalyst Center（SWIM）・Catalyst SD-WAN・Meraki・Nexus のソフトウェア更新'
        elif v == '構築 223／障害対応 224': cell.value = '構築 223・225・227・229・231・233／障害対応 224・226・228・230・232・234'
        elif v == '2026/12/23': cell.value = '2026/12/26'
        elif isinstance(v, str) and v.endswith('件（正常系 15・セキュリティ 0・故障試験 4・復旧確認 5）'):
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (sum(tot.values()), tot['正常系'], tot['セキュリティ'], tot['故障試験'], tot['復旧確認'])
r0 = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート'][0]
sa = [copy.copy(c.cell(row=r0 + 1, column=k)._style) for k in (1, 2)]
rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 223', old[0][1]), ('お題 224', old[1][1])] + [('お題 %d' % no, S[no][0]) for no in NOS]
for i, (a, b) in enumerate(rows):
    for k, v in ((1, a), (2, b)):
        cell = c.cell(row=r0 + 1 + i, column=k); cell._style = copy.copy(sa[k - 1]); cell.value = v
order = ['表紙', '一覧', 'お題 223', 'お題 224'] + ['お題 %d' % n for n in NOS]
wb._sheets = [wb[n] for n in order]
wb.active = 0
wb.save(OUT); print(OUT, tot, sum(tot.values()))
