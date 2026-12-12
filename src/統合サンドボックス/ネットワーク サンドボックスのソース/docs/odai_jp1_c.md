<!--SEC 170-->
## お題 170 障害対応 79 JP1/Base と JP1/IM3

お題 161 を解答例どおりに仕上げた JP1IM1・WEB01・WEB02・AP01 で起きた障害です。イベントが届かないときは、発生したサーバーから順に見ます：そのサーバーのイベント DB にあるか（jevexport）→ 転送設定の条件に合うか（forward）→ 上位を知っているか（jbsrt_get）→ 上位に届くか（名前解決と 20098/tcp）。転送に失敗すると、JP1/Base は統合トレースログ（/var/opt/hitachi/HNTRLib2/spool/hntr21.log）に書いて、あとで再送します。テンプレートは「開く・新規」→「障害対応」の「お題 170-1」〜「お題 170-3」です。

### 170-1 WEB02 のイベントが JP1/IM3 に出ない

> 申告（監視担当）：WEB02 で jevsend で出した Error のイベントが、JP1IM1 の IM - View に出ない。WEB01・AP01 のイベントは出る。作業記録：WEB02 は先週ディスクを交換したので、OS と JP1/Base を入れなおした（転送設定 forward は控えから戻した）。

- [ ] WEB02 で jevsend -i 102 -e SEVERITY=Error → JP1IM1 の jcoevtreport に web02 のイベント。WEB02 の jbsrt_get に上位の jp1im1

ヒント：入れなおしたサーバーは、構成定義（自分の上位）を持っていない。マネージャーから配りなおすには、そのサーバーの構成管理のポート（20306/tcp）に届く必要がある。jbsrt_distrib の結果を読む。

### 170-2 AP01 の Warning が届かない

> 申告（監視担当）：AP01（Windows）で出る Warning のイベントが IM - View に出ない。Error は出る。作業記録：AP01 の転送設定ファイル（forward）を、テストのイベントが多すぎるので見直して jevreload した。

- [ ] AP01 で jevsend -i 104 -e SEVERITY=Warning → JP1IM1 に届く。Information の雑多なイベントは今までどおり届かない

ヒント：AP01 の jevexport にはイベントがある（AP01 の中までは来ている）。forward の E.SEVERITY の並び。

### 170-3 WEB01 のイベントが朝から届かない

> 申告（監視担当）：今朝から WEB01 のイベントが IM - View に 1 件も出ない。WEB02・AP01 のイベントは出る。作業記録：WEB01 の /etc/hosts を整理して、古い行を消した。

- [ ] WEB01 のイベントが JP1IM1 に届く。止まっていた間のイベント（disk usage 88%）も、直したあと届く

ヒント：WEB01 の統合トレースログに「転送できませんでした」とその理由。上位は jp1im1 という名前で覚えている（getent hosts jp1im1）。直したあと、ためていたイベントがどうなるか。

<!--SEC 171-->
## お題 171 障害対応 80 ログの監視

お題 162 を解答例どおりに仕上げたログの監視（WEB01 の APPLOG、DB01 の DBLOG、AP01 のイベントログトラップ）で起きた障害です。ログがイベントにならないときは、トラップが動いているか（jevlogstat、Windows は Get-Service JP1_Base*）→ 動作定義の条件（ACTDEF・MARKSTR）とログの行を見比べる → 再起動のあとなら、起動時に始める設定（jevlog_start.conf・サービスのスタートアップ）を見ます。

### 171-1 アプリの ERROR がイベントにならない

> 申告（Web 担当）：WEB01 のアプリ（/opt/minato/logs/app.log）に ERROR が出ているのに、JP1/IM3 に Error のイベント（00000111）が来ない。WARN（00000112）は来る。作業記録：applog.conf に FATAL の条件（Critical 00000113）を足して、jevlogreload で読み込みなおした。

- [ ] app.log の ERROR の行 → JP1IM1 に 00000111 Error。WARN・FATAL も今までどおり

ヒント：ログの行（2026-11-29 09:10:01 ERROR payment api timeout）と、ACTDEF の正規表現を 1 文字ずつ見比べる。大文字と小文字は区別される。

### 171-2 DB01 の再起動のあと、DB のエラーが来ない

> 申告（DB 担当）：DB01 を再起動（カーネルの更新）してから、minato-db の ERROR が JP1/IM3 に来ない。作業記録：再起動の前に、jevlog_start.conf の見た目を整えた（コメントを足した）。

- [ ] logger -t minato-db 'ERROR …' → JP1IM1 に 00000121。DB01 を再起動しても DBLOG が自動で始まる

ヒント：jevlogstat に DBLOG があるか。統合トレースログに「jevlog_start.conf の DBLOG を開始できませんでした」とその理由。監視するファイルの名前。

### 171-3 AP01 の再起動のあと、MinatoApp のエラーが来ない

> 申告（業務アプリ担当）：AP01（Windows）を Windows Update で再起動してから、MinatoApp のエラー（00000131）が JP1/IM3 に来ない。作業記録：再起動の前に、使っていないサービスを「手動」にする整理をした。

- [ ] eventcreate /t ERROR /so MinatoApp … → JP1IM1 に 00000131。AP01 を再起動しても続く

ヒント：Get-Service JP1_Base* と、JP1_Base_Evtrap のスタートアップの種類（Get-Service … | Select-Object Name,StartType,Status）。

<!--SEC 172-->
## お題 172 障害対応 81 統合監視

お題 163 を解答例どおりに仕上げた自動アクション（RESTART-HTTPD・MAIL-OPS）・重大度変更（ORDER-EXPORT）で起きた障害です。自動アクションは jcashowa（IM - View の［自動アクション］）に、実行したか・抑止したか・実行できなかった理由が残ります。重大度変更は jcoevtreport の「変更前の重大度」の列で、変わったかどうかがわかります。

### 172-1 WEB02 の httpd が自動で再起動されない

> 申告（Web 担当）：WEB02 の httpd が止まって、停止のイベント（00000141）も出たのに、自動で再起動されなかった（WEB01 では再起動される）。作業記録：WEB02 のユーザーマッピング（jp1BsUmap.conf）を、ほかのサーバーに合わせて書き直して jbsmkumap した。

- [ ] WEB02 の httpd を止めて 00000141 → 自動で active に戻る（jcashowa に RESTART-HTTPD の「終了」）

ヒント：jcashowa の「実行できません」の理由。自動アクションの依頼元は JP1IM1（jp1im1）。WEB02 の jbsgetumap の「サーバーホスト」の欄。直したあと、すぐにもう一度試すと抑止（det 300）に当たる。

### 172-2 OrderExport の失敗が Critical にならない

> 申告（業務アプリ担当）：AP01 の受注データの出力の失敗（OrderExport、00000131）が、IM - View で Critical にならず Error のまま。作業記録：重大度変更の定義（jcochsev.conf）に、間違えてほかのイベントを変えないように条件を 1 つ足して jco_spmd_reload した。

- [ ] OrderExport の失敗 → jcoevtreport の重大度 Critical、変更前 Error。ほかの 00000131 は Error のまま

ヒント：重大度変更の条件は、変える前のイベントで判定する。足した条件の E.SEVERITY の値。

### 172-3 Critical のメールが来なかった

> 申告（運用担当）：WEB01 の httpd 停止（Error）のメールは来たが、そのすぐあとの AP01 の受注データの出力の失敗（Critical）のメールが来なかった。作業記録：同じ障害でメールが何通も来ると言われたので、MAIL-OPS に抑止時間を入れて jcachange した。

- [ ] Error 以上のイベントが続けて来ても、それぞれ ops にメールが届く

ヒント：jcashowa の MAIL-OPS の状態（抑止）。det は「同じアクションの定義」をまとめて止める（イベントやホストが違っても）。メールの数を減らしたいなら、ほかのやり方（繰り返しイベント）を考える。

<!--SEC 173-->
## お題 173 障害対応 82 JP1/AJS3 の基本

お題 164 を解答例どおりに仕上げた夜間バッチ /MINATO/NIGHTLY（DBBKUP（DB01・batch）→ LOGARC（WEB01）・EXPORT（AP01 の PC ジョブ））で起きた障害です。ジョブの失敗は、ajsshow -R の状態（起動失敗・異常検出終了）→ JP1/AJS3 - View の実行結果の詳細（理由）→ 実行先（エージェントの接続・ユーザーマッピング・パスワード）の順に見ます。直したら ajsrerun で、失敗したジョブから動かしなおします。

### 173-1 夜間バッチの DBBKUP が起動失敗

> 申告（バッチ担当）：夜間バッチ /MINATO/NIGHTLY が異常終了した（DBBKUP が起動失敗、LOGARC・EXPORT は動いていない）。作業記録：昨日、DB01 のユーザーマッピングを見直して、root だけにして jbsmkumap した。

- [ ] ajsrerun → NIGHTLY が正常終了（DBBKUP は batch で動き、/backup のファイルは batch の持ち物）

ヒント：DBBKUP の un=（OS ユーザー）と、DB01 の jbsgetumap。

### 173-2 パッチ適用のあと LOGARC が起動失敗

> 申告（バッチ担当）：WEB01 のパッチ適用（再起動）のあとの夜間バッチで、LOGARC（WEB01）が起動失敗になった。DBBKUP と EXPORT は正常終了。作業記録：WEB01 は再起動の前に、AJS3 のポート（20242/tcp）を firewall-cmd で開けなおしておいた。

- [ ] ajsrerun → NIGHTLY が正常終了。WEB01 を再起動しても 20242/tcp が開いている

ヒント：ajsagtshow -a WEB01 の CONNECT。WEB01 の firewall-cmd --list-ports と --permanent。

### 173-3 AP01 の EXPORT だけ起動失敗

> 申告（バッチ担当）：夜間バッチの EXPORT（AP01 の PC ジョブ）だけ起動失敗になった。作業記録：AP01 の Administrator のパスワードを、定期変更の手順で P@ssw0rd2027 に変えた。

- [ ] ajsrerun → EXPORT が正常終了（C:\Export\sales.csv ができる）

ヒント：AP01 の統合トレースログ（C:\Program Files\HITACHI\HNTRLib2\spool\hntr21.log）。JP1/Base に登録した OS ユーザーのパスワード（jbsmkpass）。

<!--SEC 174-->
## お題 174 障害対応 83 起動条件とリカバリー

お題 165 を解答例どおりに仕上げた /MINATO/SALES（DB01 の /data/in/sales.csv の作成で動く。IMPORT → NOTIFY、失敗したら RECOVER）で起きた障害です。起動条件の状態は ajsshow -R の 1 行目（起動条件 監視中（成立 n 回））に、定義は ajsprint に出ます。ジョブの状態とファイルの置き場所（/data/in・/data/done・/data/error）を見比べます。

### 174-1 売上ファイルを置いても SALES が動かない

> 申告（経理担当）：DB01 の /data/in に売上ファイル（sales.csv）を置いたのに、/MINATO/SALES が動かない（10 分たってもファイルがそのまま）。作業記録：昨日、SALES が動くかを確かめるため、いったん登録解除して（ajsleave）、ajsentry -n で登録しなおした。

- [ ] ファイルを置くと SALES が動き（成立 1 回）、ファイルが /data/done に移る

ヒント：ajsshow -R に「起動条件 監視中」の行があるか。-n と -c の違い。見張り始める前からあるファイルは「作成」にならない（いったんよけて、置きなおす）。

### 174-2 NG のファイルが /data/error によけられない

> 申告（経理担当）：NG の行が入った売上ファイルが /data/error によけられず、/data/in に残ったまま（IMPORT は異常検出終了で、JP1/IM3 に 00004107 は出ている）。作業記録：先週、SALES の定義を ajsprint で出して直し、ajsdefine -f で上書きした。

- [ ] NG のファイル → IMPORT が異常検出終了、RECOVER が動いてファイルが /data/error に移る

ヒント：ajsshow -R の RECOVER の状態（未実行終了）。ajsprint の RECOVER の ty=。定義を上書きするには、登録を解除してから。

### 174-3 SALES が実行中のまま終わらない

> 申告（経理担当）：売上ファイルを置いてから 1 時間たっても、/MINATO/SALES が「実行中」のまま（DB01 では取り込みが終わっていて、ファイルは /data/done に移っている）。作業記録：AJS01 の firewalld を見直して、使っていないと思ったポートを閉じた。

- [ ] SALES が正常終了になり、NOTIFY も動く

ヒント：ジョブが終わったことは、エージェントからマネージャーへ知らせる（どのポート？）。AJS01 の firewall-cmd --list-ports。直すと、ためていた知らせが届く。

<!--SEC 175-->
## お題 175 障害対応 84 カレンダーとグループ

お題 166 を解答例どおりに仕上げたカレンダー（土日・年末年始が休業日、12/26 は運用日）・DAILY・MONTHLY・WEEKLY・WEBGRP（WEB01 16・WEB02 8）で起きた障害です。予定は ajsshow -s と JP1/AJS3 - View のマンスリー、振り分けは ajsagtshow（STATUS・JOBLMT・JOB）で見ます。

### 175-1 1 月の月次処理が 1/5 になっている

> 申告（経理担当）：月次処理 /MINATO/MONTHLY の 1 月の実行予定が 2027/01/05（火）になっている。1 月の最初の営業日は 1/4（月）のはず。作業記録：年末年始のカレンダーを見直して、ジョブグループ MINATO を定義しなおした（ajsdefine -f）。

- [ ] ajsshow -s /MINATO/MONTHLY → 2027/01/04 06:00（月）。DAILY・WEEKLY も計画実行のまま

ヒント：ajsprint -F AJSROOT1 /MINATO の cl= の行を、休業日の表（12/29〜1/3）と見比べる。グループを上書きするには、下のジョブネットの登録を全部解除してから。

### 175-2 REPORT がいつもの 3 倍かかる

> 申告（Web 担当）：/MINATO/REPORT（R1〜R3）が、いつもより 3 倍近く時間がかかる。WEB02 ではジョブが動いていないように見える。作業記録：先週の WEB02 のメンテナンスのとき、ジョブが WEB02 に配られないように設定を変えた（メンテナンスは終わっている）。

- [ ] REPORT を動かすと WEB02 でもジョブが動く（ajsagtshow -a WEB02 の JOB が 1 以上）

ヒント：ajsagtshow -a WEB02 の JOBLMT（時間帯ごとの同時実行数）。メンテナンスのときは保留（-t h）を使えば戻し忘れに気づきやすい。

### 175-3 年始の週次処理が予定にない

> 申告（経理担当）：1/1（金・休業日）の週の週次処理 /MINATO/WEEKLY が実行予定に出ていない。休業日の金曜は前の営業日に振り替える約束のはず（12/28（月）に動いてほしい）。

- [ ] ajsshow -s /MINATO/WEEKLY に 2026/12/28 18:00（月）

ヒント：1/1 から前の運用日まで何日さかのぼるか（12/31・12/30・12/29 は休業日）。shd（最大振替日数）。

<!--SEC 176-->
## お題 176 障害対応 85 JP1/PFM

お題 167 を解答例どおりに仕上げた PFM01（PFM - Manager）・エージェント（UA1web01・UA1db01・TA1ap01）・MINATO UNIX で起きた障害です。データが来ないときは jpctool service list（エージェントが Active か）とエージェントの接続先（jpcconf mgrhost display）、アラームが鳴らないときは jpctool alarm list（active か、関連付け）、JP1/IM3 に来ないときはエージェントのサーバーの forward を見ます。

### 176-1 DB01 の性能データが来ない

> 申告（DB 担当）：PFM - Web Console で DB01（UA1db01）の性能データが更新されず、DB01 のアラームも来ない。作業記録：DB01 の JP1/PFM - Agent を入れなおして、接続先の PFM - Manager を設定しなおした。

- [ ] jpctool service list で UA1db01 が Active。Web Console のレポートが更新される

ヒント：DB01 で jpcconf mgrhost display。ホスト名は hosts ファイルのとおりに。

### 176-2 ディスクが少ないのに通知が来ない

> 申告（DB 担当）：DB01 の / の空きが 5 GB を切ったのに、JP1/IM3 にディスクのイベント（00000302）が来ない。作業記録：先週、ディスクの作業のときにアラームが鳴りやまないので、アラームを 1 つ止めた（作業は終わっている）。

- [ ] DB01 の空きが 5 GB を切ると、JP1IM1 に 00000302 Error。空きが戻ると Information

ヒント：jpctool alarm list -key UNIX -table "MINATO UNIX" の active／inactive。

### 176-3 CPU が正常に戻った通知が来ない

> 申告（Web 担当）：WEB01 の CPU が高い（Error）ときのイベントは IM - View に来るが、正常に戻ったときのイベント（Information）が来ないので、回復したかどうかがわからない。作業記録：WEB01 の転送設定（forward）を、ほかのサーバーの標準の設定で上書きした。

- [ ] stress-ng で CPU を上げて下げる → JP1IM1 に 00000301 Error と Information

ヒント：アラームの JP1 イベントは、どのサーバーの JP1/Base から出るか（Action Handler=LOCAL）。WEB01 の jevexport には回復のイベントがある。

<!--SEC 177-->
## お題 177 障害対応 86 JP1/NNMi

お題 168 を解答例どおりに仕上げた NNMi（ノードグループ・JP1 イベント転送の絞り込み・インシデントの設定）で起きた障害です。NNMi にも何も出ないならノードの管理モードと状態、NNMi に出て JP1 に来ないなら JP1 イベント転送の条件（最小の重大度・ノードグループ）、JP1 に来たが重大度がおかしいならインシデントの設定を見ます。

### 177-1 SW-FL2 が止まったのに何も出ない

> 申告（2F の利用者）：2F のスイッチ SW-FL2 が止まって 2F の PC（PC-FL2）が使えなかったのに、NNMi にも JP1/IM3 にも何も出なかった。作業記録：先週の SW-FL2 の保守のとき、NNMi で保守中（サービス停止中）にした。

- [ ] SW-FL2 が止まると、NNMi に NodeDown、JP1IM1 に 00004100 Critical

ヒント：NNMi のノードの画面の管理モード、nnmtopodump.ovpl の状態（無効）。戻すのは nnmmanagementmode.ovpl。

### 177-2 SW-FL1 のダウンが JP1/IM3 に来ない

> 申告（監視担当）：1F のスイッチ SW-FL1 が止まったとき、NNMi にはインシデントが出たが、JP1/IM3 にはイベントが来なかった。作業記録：NNMi のノードグループ「ネットワーク機器」の条件を整理した（スイッチはあとで別のグループにするつもりだった）。

- [ ] SW-FL1 が止まると JP1IM1 に 00004100 Critical。サーバー（db01）の障害は今までどおり JP1 に来ない

ヒント：［JP1 イベント転送］のノードグループと、そのグループの条件（カテゴリ）。

### 177-3 SW-FL1 のダウンが Warning で来た

> 申告（監視担当）：SW-FL1 のダウンが、IM - View で Warning（黄色）として出ていて見落とした。いつもは Critical（赤）。作業記録：夜間の電話が多いので、NNMi のインシデントの設定でいくつかの重大度を下げた。

- [ ] SW-FL1 のダウン → JP1IM1 に 00004100 Critical

ヒント：NNMi のインシデントの重大度（警戒域）と、［インシデントの設定］の NodeDown・InterfaceDown。

<!--SEC 178-->
## お題 178 障害対応 87 総合

お題 169 を解答例どおりに仕上げた 4 製品の連携（WEBGRP・NIGHTLY・RERUN-NIGHTLY・PFM・NNMi）で起きた障害です。冗長化や自動の復旧が「効かなかった」ときは、その仕組みが動くための設定（再送の期限・実行先の指定・自動アクションを動かすマッピング）を見ます。

### 178-1 保守中に出た WEB01 のイベントが消えた

> 申告（監視担当）：JP1IM1 を止めた保守（20 分）のあいだに WEB01 で出たエラーのイベントが、保守のあとも IM - View に出ていない（同じ時間に WEB02 で出たイベントは届いた）。作業記録：WEB01 は先月、イベントサーバーの設定ファイル（conf）を別のシステムの設定に合わせた。

- [ ] JP1IM1 を止めている間に WEB01 で出したイベントが、再開後に届く

ヒント：WEB01 の統合トレースログの「破棄しました」。/etc/opt/jp1base/conf/event/servers/default/conf の forward-limit（秒）。

### 178-2 WEB01 が止まった夜、REPORT が失敗

> 申告（バッチ担当）：WEB01 が止まっていた夜、/MINATO/NIGHTLY の REPORT が WEB02 に回らずに起動失敗した（自動の再実行も失敗）。作業記録：先週、NIGHTLY の定義を見直した（ajsdefine -f で上書き）。

- [ ] WEB01 が止まっていても NIGHTLY が正常終了し、REPORT は WEB02 で動く（/opt/batch/report.log）

ヒント：ajsprint -F AJSROOT1 /MINATO/NIGHTLY の REPORT の ex=。

### 178-3 DBBKUP の失敗が自動で再実行されない

> 申告（バッチ担当）：DBBKUP が一時的に失敗したとき、いつもなら JP1/IM3 の自動アクションで再実行されて正常に終わるのに、今回は異常のまま残った。作業記録：AJS01 のユーザーマッピングを整理して、ジョブ用の行だけ残して jbsmkumap した。

- [ ] DBBKUP が失敗すると、RERUN-NIGHTLY が AJS01 で ajsrerun を動かし、NIGHTLY が正常終了

ヒント：jcashowa の RERUN-NIGHTLY の理由。自動アクションの依頼元はどのサーバーか。AJS01 の jbsgetumap。
