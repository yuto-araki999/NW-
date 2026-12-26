## ACI のファームウェア更新（お題 225・226）で使う画面とコマンド

APIC1 をダブルクリックして APIC の画面を開き、Admin › Firmware で操作します。スイッチ（スパイン・リーフ）はダブルクリックでコンソールを開いて確かめます。版の番号・ファイルの大きさ・MD5 はラボ用の値です。

| 画面・コマンド | わかること・すること |
| --- | --- |
| Admin › Firmware › Dashboard | APIC と全部のスイッチの版（apic-6.0(3e)・n9000-16.0(3e) など）と状態、Upgrade History（更新の記録） |
| Admin › Firmware › Images › Add Firmware to APIC | イメージを入れる（Local でパソコンのファイルを選ぶ）。APIC 用の .iso とスイッチ用の .bin の 2 つ。Download Status が Downloaded になったら MD5 を Cisco のページの値と比べる |
| Admin › Firmware › Controllers › Setup Update | APIC の更新。Version Selection → Validation（✖ があると進めない、⚠ は確かめてから進む）→ Confirmation → Begin Install |
| Admin › Firmware › Switches › Setup Update | スイッチの更新グループを作る。Upgrade Group Name と Nodes → 版 → Validation → Begin Download（イメージを配るだけ。再起動しない） |
| Switches › （グループ名）› Begin Install | そのグループのスイッチを同時にインストールして再起動する（Upgrading → Rebooting → Completed）。Delete でグループを消す |
| Admin › Import/Export › Export Policies › Configuration | 更新の前のバックアップ（Format JSON・Snapshot）。Success と .tar.gz の名前が出る |
| System › Faults | critical・major の障害。更新の前に直しておく |
| Fabric › Inventory › Pod 1 › ノード | Maintenance Mode（Normal・Maintenance (GIR)）。GIR のままのスイッチは更新できない。Commission で戻す |
| show version（スイッチ） | NXOS: version n9000-16.0(9e)、NXOS image file is: bootflash:///aci-n9000-dk9.16.0.9e.bin、Kernel uptime（再起動からの時間） |
| show vpc（リーフ） | vPC のピアがそろっているか（peer adjacency formed ok） |
| show ip ospf neighbor（CORE-RT） | L3Out のボーダー リーフ 2 台と OSPF が FULL か（片方だけなら片肺） |

更新グループの分け方：スパインの全部、vPC のペアの 2 台、APIC がつながるリーフの全部、L3Out のボーダー リーフの全部は、同じグループに入れない（ODD と EVEN に分けると片方ずつになる）。APIC の Validation は、この分け方までは見てくれません。

よくあるエラー：

| 表示 | 原因と直し方 |
| --- | --- |
| Images の Download Status が Failed（イメージの検証に失敗しました…受け取った大きさ） | ファイルが途中までしかない・壊れている。大きさと MD5 が Cisco のページと同じファイルを入れ直す（お題 226-1） |
| Validation に ✖（メンテナンス モード（GIR）のノード） | GIR のままのスイッチがある。ノードの画面で Commission（お題 226-2） |
| Validation に ✖（APIC との組み合わせ） | APIC がまだ古い版。先に Controllers で APIC をあげる（お題 226-3） |
| Validation は通るのに、Begin Install で業務が止まる | 同時に止まってはいけないスイッチ（ボーダー リーフの 2 台など）が同じグループにいる。グループを分け直す（お題 226-4） |
| APIC の Validation に ⚠（フォルト・24 時間以内のバックアップがない） | 障害を直し、Import/Export でバックアップを取ってから進む（お題 226-5） |

## Catalyst Center の SWIM（お題 227・228）で使う画面とコマンド

CATC1 をダブルクリックして Catalyst Center を開きます（admin / Minato#Cc2026）。アクセススイッチはダブルクリックでコンソールを開いて確かめます。MD5 の一部と日時はラボ用の値です。

| 画面・コマンド | わかること・すること |
| --- | --- |
| Design › Image Repository › Import Image | イメージを入れる（Select from computer）。Imported Images に版・大きさ・MD5・Status（Imported） |
| Imported Images の Assign | イメージを機器のシリーズ（Cisco Catalyst 9300 Series Switches など）に割り当てる。違うシリーズのイメージは断られる |
| シリーズの表の ☆（Golden Image） | そのシリーズの golden（会社の標準の版）にする。Assign してからでないと付けられない |
| Provision › Inventory（Focus：Software Images） | 機器ごとの Software Image（Outdated＝golden と違う、17.12.01（golden）など）と Readiness（✔・✖） |
| Outdated を押す（準備の確認） | 10 項目の結果（File transfer・NTP clock・Flash・Config register・Crypto RSA・Crypto TLS・IP Domain name・Startup config・Service Entitlement・Image Compatibility）。直したら Recheck |
| Actions › Software Images › Image Update | 6 つの手順（Task Name → Distribution Checks → Activation Checks（Skip Activation）→ Activation Order（Parallel・Sequential）→ Schedule（Now・Later）→ Summary）→ Submit |
| Actions › Software Images › Image Update Status | タスクごとの機器の状態（Distribution in Progress・Distribution Success・Activation in Progress・Activation Success・Activation Skipped・Failed）。See Details で機器で実行したコマンドと出力 |
| show version \| include Cisco IOS XE Software\|System image\|INSTALL | 版と、INSTALL モードか（BUNDLE モードの機器は SWIM の対象外） |
| show install summary | 17.12.01 が C（確定）か。I（広げただけ）が残っていると、Activation が Super package already added で失敗する |
| dir flash:・dir flash-2: | 空き（スタックは 2 号機も）と、大きなファイル |
| show startup-config | startup-config があるか（ないと Startup config check が ✖） |

Catalyst Center が Activation で機器に打つのは、お題 223 で手で打った install add file flash:… activate commit と同じコマンドです（prompt-level none を付けて、質問に答えずに進める）。

よくあるエラー：

| 表示 | 原因と直し方 |
| --- | --- |
| 9200L の機器だけ Outdated にならない（golden なし） | そのシリーズのイメージを Assign していない・golden にしていない（お題 228-1） |
| Startup config check が ✖ | write memory していない。保存して Recheck（お題 228-2） |
| Flash check が ✖（Switch 2 の flash の空きが足りません） | 2 号機の flash にキャプチャーなどの大きなファイル。要らないのを確かめて delete（お題 228-3） |
| Image Update は Success なのに版が変わらない | Skip Activation のタスクだった（Activation Skipped）。Skip Activation を外してもう一度（お題 228-4） |
| Activation が Failed（Super package already added） | CLI で install add だけしたものが残っている。install remove inactive のあともう一度（お題 228-5） |

## Catalyst SD-WAN のソフトウェア更新（お題 229・230）で使う画面とコマンド

MANAGER をダブルクリックして SD-WAN Manager を開き（admin / Sandbox#1）、Maintenance で操作します。コントローラーと WAN Edge はダブルクリックでコンソールを開いて確かめます。日時とファイルの大きさはラボ用の値です。

| 画面・コマンド | わかること・すること |
| --- | --- |
| Maintenance › Software Repository › Add New Software › Manager | ファイルを Manager に入れる。一覧に Software Version と Platform（Manager・Validator/Controller・C8300/C8200 など） |
| Maintenance › Software Upgrade（WAN Edge・Controller・Manager のタブ） | 機器ごとの Current Version・Available Versions・Default Version。チェックを入れて Upgrade・Activate・Set Default Version・Delete Available Software |
| Upgrade（Activate and Reboot） | ファイルを送って入れる。チェックを入れると続けて新しい版で再起動する |
| Activate | 入っている版で再起動する。起動したあと Manager とつながると確定（CONFIRMED auto）。決まった時間（upgrade-confirm）のうちにつながらないと前の版に戻る |
| Set Default Version | 次の再起動で使う版を新しい版にする（忘れると停電などのあと前の版で起動する） |
| Tasks | Success・Failure と Log（Failure の理由もここ） |
| request nms configuration-db backup path 〈場所〉（Manager） | 設定のデータベースのバックアップ |
| show software（コントローラー）・show sdwan software（WAN Edge） | VERSION・ACTIVE・DEFAULT・PREVIOUS・CONFIRMED。WAN Edge は空き（Available Space）も |
| request software activate 〈版〉・request software set-default 〈版〉・request software remove 〈版〉 | CLI で Activate・Default・消す（Active と Default の版は消せない） |
| show sdwan control connections・show sdwan omp peers（WAN Edge） | vmanage・vsmart とつながっているか。Controller の再起動のあいだも、受け取った経路は持ち続ける（graceful restart） |

順番は Manager → Validator → Controller → WAN Edge。コントローラーは WAN Edge と同じか新しい版でないといけません。

よくあるエラー：

| 表示 | 原因と直し方 |
| --- | --- |
| Upgrade の Version が「選べる版がありません」 | その機種のファイル（C8300 なら c8000be-…）が Software Repository にない。正しいファイルを入れる（お題 230-1） |
| 停電のあと前の版に戻った（DEFAULT が古い版） | Set Default Version をしていない。Activate のあと Set Default Version（お題 230-2） |
| （シミュレーター）VALIDATOR（…）・CONTROLLER（…） より新しい版の WAN Edge は使えません | コントローラーが古い。先に Validator・Controller をあげる（お題 230-3） |
| Tasks に Failure（/boot の空きが足りません） | 使っていない古い版が残っている。request software remove 〈版〉 で消してからもう一度（お題 230-4） |
| 新しい版で起動したのに元に戻った（upgrade-confirm timer expired） | 起動したとき Manager とつながれなかった。Manager が動いているのを確かめて Activate し直す（お題 230-5） |

## Meraki のファームウェア更新（お題 231・232）で使う画面

MERAKI をクリックしてダッシュボードを開き、Firmware upgrades タブで操作します（実機では Organization › Firmware upgrades と、Network-wide › General の Upgrade window）。機器に入る作業はありません。版の番号と日時はラボ用の値です。

| 画面 | わかること・すること |
| --- | --- |
| Overview | ネットワークごと・製品ごと（MX・MS）の Current version（Stable・Beta などの種類つき）と Status（Up to date・Upgrade available） |
| Schedule Upgrades | 製品 → ネットワーク →「選んだネットワークで版を見直す」→ Target version → 時刻（Perform the upgrade now・次の Upgrade window）→ 予定を入れる。メジャーをまたげない版は理由つきで選べない |
| Scheduled changes | 入っている予定（Meraki が自動で入れたものも）。時刻を変える・次の window にする・Cancel。オフラインの機器は Waiting のまま |
| Rollbacks | あげた記録と Rollback ボタン（あげてから 14 日以内）。Reason（Wrong version など）を選んで戻す |
| Upgrade window | ネットワークごとの、自動で更新してよい曜日と時刻（業務の外にしておく） |
| Event log | 更新の始まり・機器の再起動・オフライン・新しい版での起動・完了 |
| （シミュレーター）予定の時刻まで時計を進める | 予定の時刻まで待たずに、更新を進める |

MX が再起動するあいだ、その拠点はインターネットにも Auto VPN にも出られません。MS が再起動するあいだ、そのスイッチの PC は使えません。

よくあるエラー：

| 表示 | 原因と直し方 |
| --- | --- |
| 目当ての版が選べない（先に MX 18.107.2 に） | メジャーを 2 つまたいでいる。決まった版を経由して 2 回に分ける（お題 232-1） |
| 業務時間に更新の予定が入った（Meraki からのメール） | Upgrade window が業務時間になっている。window を直して予定を次の window に（お題 232-2） |
| 予定の時刻を過ぎても Waiting | 機器がオフラインで受け取れない。アップリンクを直す（お題 232-3） |
| Beta の版になっていた | 「いちばん新しい版」は Beta のことがある。Rollbacks で戻し、Stable を選ぶ（お題 232-4） |
| 14 日を過ぎたので Rollback はできません | Schedule Upgrades で Stable の版を選んで予定を入れる（お題 232-5） |

## Nexus の NX-OS の更新（お題 233・234）で使うコマンド

スイッチはダブルクリックでコンソールを開いて使います。ファイルの大きさ・MD5・日時はラボ用の値です。

| コマンド | わかること・すること |
| --- | --- |
| show version | NXOS: version 10.3(4a)、NXOS image file is: bootflash:///…、Hardware（機種） |
| dir bootflash:・dir usb1: | ファイルと大きさ、bytes free（空き）。usb1: は USB メモリ |
| copy usb1:〈ファイル〉 bootflash: | イメージを置く。No space left on device は空きが足りない |
| show file bootflash:〈ファイル〉 md5sum | MD5。Cisco のページの値と比べる |
| delete bootflash:〈ファイル〉 | 古いイメージや show tech を消す（いま動いているファイルは消せない） |
| show install all impact nxos bootflash:〈ファイル〉 | 何が起きるか（Impact disruptive＝再起動、Install-type reset、版の表）。何も変えない |
| install all nxos bootflash:〈ファイル〉 → y | 確認 → boot の変数の設定 → 設定の保存 → 再起動（10 秒後）まで 1 つのコマンドで |
| show install all status | 最後の install all の結果（Install has been successful など） |
| show boot | Current Boot Variables と Boot Variables on next reload（次の起動で使うファイル） |
| boot nxos bootflash:〈ファイル〉（設定）・copy running-config startup-config | 手で boot の変数を変える。保存しないと reload で元に戻る |
| show vpc・show vpc brief | ピアがそろっているか。相手が再起動中は peer link is down・自分が primary・vPC は up |

vPC のペアは 1 台ずつ。1 台目が新しい版で起動し、show vpc で peer adjacency formed ok に戻ってから 2 台目を始めます。1 台にしかつながっていないサーバー（このお題の SRV2・SRV3）は、そのリーフの再起動のあいだ止まります。

よくあるエラー：

| 表示 | 原因と直し方 |
| --- | --- |
| %Error: No space left on device | bootflash に古いイメージや show tech が残っている。要らないものを delete（お題 234-1） |
| Verifying image … for boot variable "nxos". … FAIL | イメージが途中までしかない・壊れている。MD5 が Cisco の値と同じファイルを置き直す（お題 234-2） |
| 2 台目を始めたらサーバーが止まった | 1 台目がまだ再起動中だった。show vpc でピアがそろってから始める（お題 234-3） |
| reload したのに版が変わらない | boot の変数が古いファイルのまま。install all を使う（お題 234-4） |
| Verifying image type. … FAIL（Image type check failed） | 機種に合わないイメージ（Cloud Scale の機種に nxos64-msll）。nxos64-cs を使う（お題 234-5） |
| Reason に（シミュレーター）ISSU はまねしていません | non-disruptive（ISSU）は、このサンドボックスでは再現していない。ふつうの install all で、1 台ずつ |
