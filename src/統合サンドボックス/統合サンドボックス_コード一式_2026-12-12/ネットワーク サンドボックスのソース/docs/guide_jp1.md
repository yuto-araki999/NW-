### JP1 Version 13（お題 161〜178）

お題 161〜178 の JP1 は、サーバー（Rocky Linux 9・Windows Server 2022）に入った製品として動きます。どのサーバーに何が入っているかは、機器の画面（ペイン）の「JP1」の欄に出ます（JP1/Base の稼働状態・上位のマネージャー・再送待ちの数も）。Linux のコマンドは root のターミナルで、Windows は PowerShell で打ちます（パスが通っています）。

| 製品 | 入っているサーバー | 開く画面 | 役割 |
| --- | --- | --- | --- |
| JP1/Base | JP1 を入れたすべてのサーバー | （コマンド） | イベントサーバー・転送・ログの監視・ユーザーマッピング・コマンド実行 |
| JP1/IM3 - Manager | JP1IM1 | ダブルクリックで JP1/IM - View（jp1admin／jp1admin） | イベントを集めて見る、自動アクション・重大度変更・繰り返しイベント・監視ツリー |
| JP1/AJS3 - Manager／Agent | AJS01／実行先のサーバー | AJS01 の画面の「JP1/AJS3 - View を開く」（jp1admin／jp1admin） | ジョブネットの定義・スケジュール・実行 |
| JP1/PFM - Manager・Web Console／Agent | PFM01／見張るサーバー | PFM01 の画面の「PFM - Web Console を開く」（ADMINISTRATOR） | 性能データの収集・アラーム |
| JP1/NNMi | NNMI1 | ダブルクリックで NNMi コンソール（system／system） | ネットワーク機器の監視・インシデント・JP1 への転送 |

#### JP1/Base のコマンド

| コマンド | 意味・使い方 |
| --- | --- |
| `jbs_spmd_status`・`/etc/opt/jp1base/jbs_start`・`jbs_stop` | JP1/Base の状態・起動・停止。起動すると forward・conf・jevlog_start.conf を読む |
| `jevsend -i ID -m メッセージ -e SEVERITY=重大度 [-e 属性=値]` | JP1 イベントを出す（ID は 16 進。-i 201 は 00000201） |
| `jevexport` | このサーバーのイベント DB の中身（CSV）。転送されたかどうかに関係なく、出たイベントはここにある |
| `jevreload` | 転送設定（forward）とイベントサーバーの設定（conf）を読み込みなおす。誤りがあると前の設定のまま |
| `jbsrt_distrib [-f]`（マネージャー） | jbs_route.conf を各サーバーに配る（[Y/N] を聞く。-f は聞かない）。届かなかったサーバーは結果に出る |
| `jbsrt_get`・`jbsrt_del` | このサーバーが持っている構成定義（上位）を見る・消す |
| `jbsmkumap`・`jbsgetumap` | ユーザーマッピング（jp1BsUmap.conf）を反映する・見る |
| `jbsmkpass -u ユーザー -p パスワード`（Windows） | ジョブやコマンドを動かす OS ユーザーのパスワードを登録する。パスワードを変えたら登録しなおす |
| `jevlogstart -a 監視名 -f 動作定義 [-t 秒] ファイル…`・`jevlogstat`・`jevlogstop`・`jevlogreload` | ログファイルトラップを始める（-t は見に行く間隔）・一覧・止める・動作定義を読み込みなおす |
| `jeveltreload`（Windows） | イベントログトラップ（ntevent.conf）を読み込みなおす |
| `eventcreate /t ERROR /id N /so ソース /l APPLICATION /d 説明`（Windows） | イベントログに書く（イベントログトラップを試す） |

| ファイル | 中身 |
| --- | --- |
| /etc/opt/jp1base/conf/route/jbs_route.conf（マネージャー） | [マネージャー] の下に管理するホストを 1 行ずつ |
| /etc/opt/jp1base/conf/event/servers/default/forward | 転送設定。to-upper … end-to の中に条件（E.SEVERITY IN …、B.ID IN …、B.SOURCESERVER IN …）、OR の行で条件の組を並べる |
| /etc/opt/jp1base/conf/event/servers/default/conf | イベントサーバーの設定。forward-limit（再送の期限・秒、既定 86400） |
| /etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf | ユーザーマッピング。JP1 ユーザー:サーバーホスト（* はすべて）:OS ユーザー[,OS ユーザー…] |
| 動作定義ファイル（applog.conf など） | FILETYPE=SEQ、MARKSTR="正規表現"（除外）、ACTDEF=<重大度>イベント ID "正規表現"（上から順に比べる） |
| /etc/opt/jp1base/conf/event/jevlog_start.conf | START_OPT=監視名:jevlogstart のオプション（JP1/Base の起動時に始める） |
| C:\Program Files\HITACHI\JP1Base\conf\event\ntevent.conf | filter "ログ" id=イベント ID … type・source … end-filter（イベントログトラップ） |
| /var/opt/hitachi/HNTRLib2/spool/hntr21.log | 統合トレースログ。転送の失敗・再送・破棄、設定の誤り、ログオンの失敗など（Windows は C:\Program Files\HITACHI\HNTRLib2\spool\hntr21.log） |

#### JP1/IM3 - Manager のコマンド（JP1IM1）

| コマンド | 意味・使い方 |
| --- | --- |
| `jco_spmd_status`・`/etc/opt/jp1cons/jco_start`・`jco_stop` | JP1/IM3 の状態・起動・停止（JP1/Base が先に動いている必要がある） |
| `jcoevtreport` | 届いたイベントの一覧（通番・ID・重大度・変更前の重大度・時刻・登録ホスト・対処状況・繰り返し・メッセージ） |
| `jcochstat -k PROCESSED｜PROCESSING｜HELD｜UNPROCESSED -n 通番[,通番]` | 対処状況を変える（IM - View でも） |
| `jcamakea`・`jcachange`・`jcastatus` | actdef.conf の書き方を確かめる・読み込む・状態を見る |
| `jcashowa` | 自動アクションの結果（終了・抑止・実行できません と理由、出力） |
| `jcoimdef [-chsev ON｜OFF] [-storm ON｜OFF]` | 重大度変更・繰り返しイベントの機能を変える（JP1/IM3 の再起動で有効） |
| `jco_spmd_reload` | 重大度変更の定義（jcochsev.conf）などを読み込みなおす |

| ファイル | 中身 |
| --- | --- |
| /etc/opt/jp1cons/conf/action/actdef.conf | DESC_VERSION=4。act 名前 … end-act（aid・prm・eid・cnd … end-cnd・usr・hst・cmd・det）。`$EVHOST`・`$EVSEV`・`$EVID`・`$EVMSG`・`$EV"属性"` が使える |
| /etc/opt/jp1cons/conf/chsev/jcochsev.conf | DESC_VERSION=2。def 名前 … cnd … end-cnd・sev 重大度 … end-def（条件は変える前のイベントで判定） |

#### JP1/AJS3 のコマンド（AJS01）

| コマンド | 意味・使い方 |
| --- | --- |
| `jajs_spmd_status`・`jajs_start`・`jajs_stop` | JP1/AJS3 の状態・起動・停止 |
| `ajsagtadd -a 名前 -s ホスト [-c 00:00-00:00=最大数]`・`ajsagtadd -g グループ -l 名前:優先度,…` | 実行エージェント・グループを作る（優先度 1〜16、大きいほど先） |
| `ajsagtalt -a 名前 [-s ホスト] [-c …] [-t h｜e]`・`ajsagtshow -a 名前｜-g グループ`・`ajsagtdel` | 変える（-t h 保留、-t e 戻す）・見る（STATUS・CONNECT・JOB）・消す |
| `ajsdefine -F AJSROOT1 [-d 定義先] [-f] ファイル` | ユニット定義ファイルを登録する（-f は上書き。実行登録中は ajsleave してから） |
| `ajsprint -F AJSROOT1 ユニット`・`ajsname -F AJSROOT1 -R /…`・`ajsdelete` | 定義を出す（ファイルに出して直して -f で戻せる）・一覧・消す |
| `ajsentry -F AJSROOT1 [-n｜-c] ジョブネット` | 実行登録。なし＝計画実行、-n＝即時実行、-c＝起動条件付き |
| `ajsleave`・`ajsshow -F AJSROOT1 [-R] [-s] [-g 世代数]` | 登録を解除する・状態（-R は下のユニットまで、-s は実行予定） |
| `ajsrerun -F AJSROOT1 ジョブネット`・`ajskill` | 異常終了したところから再実行・強制終了 |

ユニット定義の書き方：`unit=名前,,jp1admin,;` `{` 属性 `}`。ty=g（ジョブグループ）・n（ジョブネット）・j（UNIX ジョブ）・pj（PC ジョブ）・rj（リカバリージョブ）・rc（起動条件）・flwj（ファイル監視）。ジョブは sc=（スクリプト）・prm=（引数）・ex=（実行エージェントかグループ）・un=（OS ユーザー）。ジョブネットは ar=(f=前,t=後)・sd=（実行日：en 毎日、*1 第 1 運用日、fr 金曜、yyyy/mm/dd）・st=（時刻）・cy=（繰り返し）・sh=（休業日の振り替え：ca・be・af・no）・shd=（最大振替日数）。ジョブグループは cl=（休業日：曜日か日付）・op=（運用日）。

#### JP1/PFM のコマンド

| コマンド | 意味・使い方 |
| --- | --- |
| `jpcspm start｜stop -key all` | PFM のサービスを起動・停止（マネージャーでもエージェントでも） |
| `jpcconf mgrhost define -host マネージャー [-y]`・`jpcconf mgrhost display`（エージェント） | 接続先の PFM - Manager を決める（サービスを止めてから）・見る |
| `jpctool service list -id "*"`（マネージャー） | 登録されたサービス（UA1web01 など）と状態（Active） |
| `jpctool alarm check｜import -f ファイル [-y]` | アラーム定義ファイルを確かめる・取り込む |
| `jpctool alarm list [-key UNIX｜Windows] [-table テーブル]`・`export` | アラームテーブル・アラーム（active／inactive・条件・JP1 イベント）・関連付けを見る・出す |
| `jpctool alarm bind｜unbind -key … -table … -id サービス ID [-add]` | エージェントに関連付ける（-add は追加）・外す |
| `jpctool alarm active｜inactive -key … -table … [-alarm アラーム]` | アラームを有効・無効にする |

#### JP1/NNMi のコマンド（NNMI1）

| コマンド | 意味・使い方 |
| --- | --- |
| `nnmtopodump.ovpl -type node -u system -p system` | ノードの一覧（状態・カテゴリ）。保守中（OUTOFSERVICE）のノードは状態が「無効」 |
| `nnmmanagementmode.ovpl -u system -p system -node.name ノード -mode MANAGED｜NOTMANAGED｜OUTOFSERVICE` | ノードの管理モードを変える |
| `nnmtrapdump.ovpl [-last N]` | 受け取ったトラップと、どう扱ったか（インシデントにした・設定で無効） |

NNMi コンソールの［ノードグループ］・［インシデントの設定］・［JP1 イベント転送］で、グループの条件、インシデントの有効／無効と重大度、JP1 に送る条件（最小の重大度・ノードグループ）を決めます。ノードの画面で管理モードとインタフェースの管理対象外を変えられます。

#### JP1 の障害対応の調べ方

| 症状 | 見る順番 |
| --- | --- |
| イベントが JP1/IM3 に来ない | 発生したサーバーの jevexport → forward の条件 → jbsrt_get（上位）→ 統合トレースログ（名前解決・20098/tcp）→ マネージャーの jco_spmd_status |
| ログがイベントにならない | jevlogstat（Windows は Get-Service JP1_Base*）→ 動作定義の ACTDEF・MARKSTR とログの行 → 再起動のあとなら jevlog_start.conf・スタートアップの種類・統合トレースログ |
| 自動アクションが動かない | jcashowa の状態と理由（抑止・実行できません）→ 実行先のマッピング（依頼元のマネージャー名）→ actdef の条件・det → jcachange したか |
| ジョブが起動失敗 | ajsshow -R → JP1/AJS3 - View の実行結果詳細 → 実行先（ajsagtshow の CONNECT、20242/tcp、マッピング、un=、パスワード、スクリプトの有無） |
| ジョブが実行中のまま | 実行先でスクリプトが終わったか → 実行先から AJS01 の 20243/tcp |
| 起動条件で動かない | ajsshow -R の「起動条件 監視中」の行（成立の回数・接続のエラー）→ ajsentry -c で登録したか → ajsprint の監視ファイル |
| PFM のデータ・アラームが来ない | jpctool service list（Active か）→ エージェントの jpcconf mgrhost display → jpctool alarm list（active・関連付け）→ エージェントのサーバーの forward |
| NNMi の障害が来ない | ノードの管理モード（OUTOFSERVICE のまま？）→ NNMi のインシデント → JP1 イベント転送の最小の重大度とノードグループ → インシデントの設定 |
