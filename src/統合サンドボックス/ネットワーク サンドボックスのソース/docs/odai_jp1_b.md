<!--SEC 161-->
## お題 161 JP1/Base と JP1/IM3 の基本

サーバーで起きた出来事（JP1 イベント）を、監視の担当が見る 1 か所（JP1/IM3 - Manager の JP1IM1）に集めます。JP1/Base を入れただけのサーバーは、自分のイベント DB にイベントをためるだけで、だれにも送りません。マネージャーで「だれの上位がだれか」（構成定義）を書いて配り、各サーバーで「どのイベントを上位へ送るか」（転送設定）を決めると、IM - View にイベントが並びます。

### 機器と配線

機器：GW-RT（10.161.10.1）、SW-SRV、JP1IM1（10.161.10.10、JP1/IM3 - Manager と JP1/Base、Rocky Linux 9）、WEB01（.21）・WEB02（.22）（Rocky Linux 9、JP1/Base）、AP01（.31、Windows Server 2022、JP1/Base）。製品は入れたばかりで、構成定義も転送設定もありません。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-SRV | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1〜0/4 | JP1IM1・WEB01・WEB02・AP01 | Ethernet0 |

### 要件

1. ポート：JP1IM1 で 20098/tcp（イベントの受け取り）、WEB01・WEB02 で 20306/tcp（構成定義の受け取り）と 20238/tcp（コマンド実行）を開ける（--permanent で、再起動しても残るように）
2. 構成定義：JP1IM1 の /etc/opt/jp1base/conf/route/jbs_route.conf に、マネージャー [jp1im1] の下に web01・web02・ap01 を書き、jbsrt_distrib で配る
3. 転送設定：WEB01・WEB02・AP01 の forward で、重大度 Warning 以上と、業務の開始・終了の知らせ（イベント ID 00000201、Information）を上位へ送る。それ以外（Information の雑多なイベント）は送らない。書いたら jevreload
4. jevsend で、送るものと送らないものを出して確かめる
5. IM - View（jp1admin／jp1admin）でイベントを見て、対処状況（処理中・対処済み）を付ける。コマンドでは jcochstat

### パラメータシート

| 項目 | 値 |
| --- | --- |
| マネージャー | JP1IM1（ホスト名 jp1im1）。JP1/IM3 - Manager 13-10・JP1/Base 13-10 |
| エージェント | web01・web02（Linux）、ap01（Windows）。JP1/Base 13-10 |
| ポート | JP1IM1：20098/tcp。WEB01・WEB02：20306/tcp・20238/tcp（AP01 はインストール時に Windows ファイアウォールの規則が入っている） |
| 構成定義 | jbs_route.conf：1 行目 [jp1im1]、その下に web01・web02・ap01（1 行に 1 台） |
| 転送設定（forward） | to-upper／E.SEVERITY IN Emergency Alert Critical Error Warning／OR／B.ID IN 00000201／end-to |
| forward の場所 | Linux：/etc/opt/jp1base/conf/event/servers/default/forward、Windows：C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward |
| 試すイベント | WEB01：00000201 Information（届く）・00000999 Information（届かない）・00000101 Warning（届く）、WEB02：00000102 Error、AP01：00000103 Error |

### 進める順番

1. firewall-cmd --add-port=…/tcp --permanent → firewall-cmd --reload（JP1IM1・WEB01・WEB02）
2. JP1IM1：jbs_route.conf を書く → jbsrt_distrib（y で配る）→ jbsrt_get で確かめる。各サーバーでも jbsrt_get
3. WEB01・WEB02：forward を書く → jevreload。AP01：Set-Content で forward を書く → jevreload
4. 各サーバーで jevsend -i <ID> -m <メッセージ> -e SEVERITY=<重大度>
5. JP1IM1：jcoevtreport で一覧、IM - View の［イベント］で詳細と対処状況。jcochstat -k PROCESSING -n <通番>

### つまずきやすい点

- イベントの流れは「発生したサーバーのイベント DB → 転送設定 → 上位のイベントサーバー（20098）」。どこで止まっているかは、発生したサーバーで jevexport（自分の DB にはある？）→ forward → jbsrt_get（上位はだれ？）の順に見る
- jbsrt_distrib は、構成定義に書いたサーバーの 20306/tcp に届かないと、そのサーバーには配れない（そのサーバーは上位を知らないまま）
- forward は条件に合うものだけを送る。OR の行で条件の組を並べる。書き換えたら jevreload（読み込みなおすまでは前の設定で動く）
- イベント ID は 16 進 8 けた。jevsend -i 201 は 00000201 になる
- firewall-cmd の --permanent を付けないと、再起動で消える

### 確認項目

- [ ] JP1IM1 で jbsrt_get → [jp1im1] の下に web01・web02・ap01。WEB01・AP01 でも jbsrt_get に自分と上位の jp1im1
- [ ] WEB01 で jevsend（00000201 Information・00000101 Warning）、WEB02（00000102 Error）、AP01（00000103 Error）→ JP1IM1 の jcoevtreport に 4 件とも届く
- [ ] WEB01 で jevsend -i 999 -e SEVERITY=Information → JP1IM1 には届かない（WEB01 の jevexport にはある）
- [ ] IM - View で 1 件を処理中、2 件を対処済みにする → jcoevtreport の対処状況が変わる

<!--SEC 162-->
## お題 162 ログの監視（ログファイルトラップとイベントログトラップ）

アプリや OS は、エラーを JP1 イベントではなくログに書きます。JP1/Base のログファイルトラップでテキストのログを見張り、決めた文字列の行を JP1 イベントにします。Windows のイベントログは、イベントログトラップで同じことをします。どちらも「何をイベントにするか」を定義ファイルに書き、サーバーを再起動しても見張りが続くようにします。

### 機器と配線

機器：お題 161 の仕上がり（構成定義を配布済み、転送設定は Warning 以上と 00000201）の JP1IM1（10.162.10.10）、WEB01（.21、アプリが /opt/minato/logs/app.log にログを書く）、DB01（.22、DB の minato-db が syslog（/var/log/messages）に書く）、AP01（.31、アプリ MinatoApp がイベントログ（Application）に書く）。

### 要件

1. WEB01：/opt/minato/logs/app.log の ERROR の行を Error（イベント ID 00000111）、WARN の行を Warning（00000112）にする。DEBUG を含む行は、ERROR や WARN があってもイベントにしない。動作定義ファイルは /etc/opt/jp1base/conf/event/applog.conf、監視名 APPLOG
2. WEB01 を再起動しても APPLOG が自動で始まる（jevlog_start.conf）
3. DB01：/var/log/messages の minato-db の ERROR を Error（00000121）にする（監視名 DBLOG、dblog.conf）。再起動しても続く
4. AP01：アプリケーションログの、ソース MinatoApp の種類「エラー」のイベントを JP1 イベント 00000131 にする（ntevent.conf）。サービス JP1/Base EventlogTrap を自動起動にして開始する
5. JP1/IM3 に 4 種類のイベントが届き、DEBUG の行・INFO の行・ほかのアプリのエラーは届かないことを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| applog.conf | FILETYPE=SEQ／MARKSTR="DEBUG"／ACTDEF=<Error>00000111 "ERROR"／ACTDEF=<Warning>00000112 "WARN" |
| APPLOG の開始 | jevlogstart -a APPLOG -f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log |
| dblog.conf | FILETYPE=SEQ／ACTDEF=<Error>00000121 "minato-db.*ERROR" |
| jevlog_start.conf | START_OPT=APPLOG:-f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log（WEB01）、START_OPT=DBLOG:-f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages（DB01） |
| ntevent.conf（AP01） | retry-times 3／retry-interval 3／filter "Application" id=00000131／type Error／source 'MinatoApp'／end-filter |
| ntevent.conf の場所 | C:\Program Files\HITACHI\JP1Base\conf\event\ntevent.conf |
| サービス | JP1_Base_Evtrap（表示名 JP1/Base EventlogTrap）：スタートアップの種類 自動、開始 |

### 進める順番

1. WEB01：applog.conf を書く → jevlogstart → jevlogstat で動いていることを見る
2. WEB01：jevlog_start.conf に START_OPT の行 → reboot → jevlogstat（自動で始まった）
3. DB01：dblog.conf → jevlogstart → jevlog_start.conf
4. AP01：ntevent.conf → Set-Service JP1_Base_Evtrap -StartupType Automatic → Start-Service JP1_Base_Evtrap
5. WEB01 で echo '… ERROR …' >> app.log、DB01 で logger -t minato-db 'ERROR …'、AP01 で eventcreate /t ERROR /so MinatoApp … → JP1IM1 の jcoevtreport

### つまずきやすい点

- ACTDEF の文字列は正規表現で、大文字と小文字を区別する（"ERROR" は error に合わない）。1 行が複数の ACTDEF に合うときは、上の行が使われる
- MARKSTR に合う行は、ACTDEF に合っても捨てる（除外）
- ログファイルトラップは「始めてからあとに書かれた行」を見る。始める前の行はイベントにならない
- jevlogstart で始めたトラップは、JP1/Base やサーバーを再起動すると消える。続けるものは jevlog_start.conf の START_OPT に書く（監視名:オプション）
- 監視するファイルがないとトラップは始まらない（ファイルの名前の書き間違いに注意）。jevlog_start.conf の行が始まらなかったことは統合トレースログに残る
- ntevent.conf は書き換えただけでは効かない。JP1/Base EventlogTrap の開始（再起動）か jeveltreload

### 確認項目

- [ ] WEB01 で jevlogstat → APPLOG（/opt/minato/logs/app.log、applog.conf）。reboot のあとも APPLOG
- [ ] DB01 で jevlogstat → DBLOG（/var/log/messages）
- [ ] AP01 で Get-Service JP1_Base_Evtrap → Running（スタートアップの種類 Automatic）
- [ ] WEB01 の ERROR・WARN、DB01 の minato-db の ERROR、AP01 の MinatoApp のエラー → JP1IM1 の jcoevtreport に 00000111 Error・00000112 Warning・00000121 Error・00000131 Error
- [ ] WEB01 の「DEBUG ERROR …」の行、DB01 の minato-db の INFO、AP01 のソース OtherApp のエラー → どれも JP1IM1 に届かない

<!--SEC 163-->
## お題 163 JP1/IM3 の統合監視（自動アクション・重大度変更・繰り返しイベント・監視ツリー）

イベントを集めたら、次は「人が見なくても動く」「見る人が迷わない」ようにします。httpd が止まったイベントが来たら、そのサーバーで自動で再起動し（自動アクション）、Error 以上は運用担当にメールします。重要な失敗は重大度を上げ（重大度変更）、同じ警告が続くときは 1 件にまとめ（繰り返しイベント）、サーバーごとの状態は監視ツリーで色で見ます。

### 機器と配線

機器：お題 161・162 の仕上がりの JP1IM1（10.163.10.10、運用担当 ops のメールボックス（Postfix）あり）、WEB01（.21）・WEB02（.22）（httpd が動いている）、AP01（.31、MinatoApp のエラーを 00000131 にするイベントログトラップあり）。WEB01 の app.log の WARN は 00000112 になります。

### 要件

1. ユーザーマッピング：WEB01・WEB02・JP1IM1 で、JP1 ユーザー jp1admin がマネージャー jp1im1 からの依頼で root として動けるようにする（jp1admin:jp1im1:root）
2. 自動アクション RESTART-HTTPD：イベント ID 00000141（httpd の停止の知らせ）で登録ホストが web01 か web02 なら、そのホストで systemctl restart httpd。同じ障害で何度も動かないように抑止 300 秒
3. 自動アクション MAIL-OPS：重大度 Error 以上のイベントで、JP1IM1 から ops に「[JP1] 重大度 ホスト ID」の件名でメール
4. 重大度変更：AP01 の 00000131 のうち、メッセージに OrderExport を含むもの（受注データの出力の失敗）を Critical にする
5. 繰り返しイベント：WEB01 の 00000112（遅い応答の WARN）が続くときは 1 件にまとめる（終了監視時間 300 秒）
6. 監視ツリーを生成し、WEB01 のイベントを対処済みにすると色が戻ることを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ユーザーマッピング | jp1admin:jp1im1:root（WEB01・WEB02・JP1IM1 の jp1BsUmap.conf、jbsmkumap） |
| actdef.conf | /etc/opt/jp1cons/conf/action/actdef.conf、DESC_VERSION=4 |
| RESTART-HTTPD | aid 1、eid 00000141、cnd B.SOURCESERVER IN web01 web02、usr jp1admin、hst $EVHOST、cmd systemctl restart httpd; systemctl is-active httpd、det 300 |
| MAIL-OPS | prm 1、aid 2、eid *、cnd E.SEVERITY IN Emergency Alert Critical Error、usr jp1admin、cmd echo "$EVMSG" \| mail -s "[JP1] $EVSEV $EVHOST $EVID" ops |
| 重大度変更 | jcoimdef -chsev ON → JP1/IM3 の再起動。jcochsev.conf（DESC_VERSION=2）：def ORDER-EXPORT／cnd B.ID IN 00000131・B.MESSAGE SUBSTR OrderExport／sev Critical → jco_spmd_reload |
| 繰り返しイベント | jcoimdef -storm ON → 再起動。条件 WEB01-WARN：B.ID IN 00000112 かつ B.SOURCESERVER IN web01、同じとみなす属性 B.ID・B.SOURCESERVER、終了監視時間 300 秒（IM - View の［繰り返しイベント］） |
| メールの確認 | JP1IM1 で mail -H -f /var/spool/mail/ops |

### 進める順番

1. WEB01・WEB02・JP1IM1：jp1BsUmap.conf に 1 行 → jbsmkumap → jbsgetumap
2. JP1IM1：actdef.conf → jcamakea（書き方の確認）→ jcachange（反映）→ jcastatus
3. WEB01 で systemctl stop httpd → jevsend -i 141 -m 'httpd stopped' -e SEVERITY=Error → jcashowa と systemctl is-active httpd
4. jcoimdef -chsev ON → jco_stop・jco_start → jcochsev.conf → jco_spmd_reload → AP01 で eventcreate
5. jcoimdef -storm ON → 再起動 → IM - View の［繰り返しイベント］で条件を追加 → WEB01 の app.log に WARN を 5 行
6. IM - View の［監視ツリー］→「構成情報からツリーを生成」→ web01 のイベントを対処済み

### つまずきやすい点

- 自動アクションのコマンドは、実行するサーバー（hst）の JP1/Base が、マッピング（JP1 ユーザー:依頼元のマネージャー:OS ユーザー）で OS ユーザーに置き換えて動かす。マッピングがないと「実行できません」
- actdef.conf は書いただけでは効かない。jcamakea で誤りを見て、jcachange で読み込む
- det（抑止）はアクションの定義ごと。同じアクションは、ホストやイベントが違っても抑止の時間のあいだ動かない
- 重大度変更の条件は「変える前の」イベントで判定する。変えたあとの重大度（Critical）を条件に書くと合わない
- jcoimdef の -chsev・-storm は、JP1/IM3 を再起動するまで効かない（jcoimdef で「現在の値」と「次の起動から」を見る）

### 確認項目

- [ ] WEB01・WEB02・JP1IM1 の jbsgetumap に jp1admin:jp1im1:root
- [ ] jcastatus → 稼働中、アクション 2 件
- [ ] WEB01 で httpd を止めて 00000141 → 数秒で httpd が active、jcashowa に RESTART-HTTPD（web01）と MAIL-OPS、ops に「[JP1] Error web01 00000141」のメール
- [ ] AP01 の OrderExport の失敗 → jcoevtreport の重大度 Critical・変更前 Error。Invoice の失敗は Error のまま
- [ ] WEB01 の WARN を 5 行 → IM - View で 1 件（繰り返し 5 件・集約）
- [ ] 監視ツリーの web01 が色付き → 対処済みにすると戻る。jcochstat -k PROCESSED で対処済み

<!--SEC 164-->
## お題 164 JP1/AJS3 の基本

毎晩の処理（DB のバックアップ → ログの整理と、受注データの出力）を JP1/AJS3 で自動で動かします。どのサーバーで動かすか（実行エージェント）、だれの権限で動かすか（ユーザーマッピング）を決め、ジョブネットをユニット定義ファイルで登録し、まず即時実行で動きを確かめてから、毎日 2:00 の計画実行にします。ジョブの結果は JP1 イベントになって JP1/IM3 にも届くようにします。

### 機器と配線

機器：JP1IM1（10.164.10.10）、AJS01（.11、JP1/AJS3 - Manager、サービス AJSROOT1）、DB01（.21、JP1/AJS3 - Agent、バックアップのスクリプト /opt/batch/db_backup.sh、OS ユーザー batch）、WEB01（.22、JP1/AJS3 - Agent、/opt/batch/log_archive.sh）、AP01（.31、Windows、JP1/AJS3 - Agent、C:\Jobs\export.bat）。

### 要件

1. 実行先（DB01・WEB01・AP01）：AJS01 からの依頼で動けるユーザーマッピング（DB01 は root と batch、WEB01 は root、AP01 は Administrator）。DB01・WEB01 は 20242/tcp と 20306/tcp を開ける。AP01 は Administrator のパスワードを JP1/Base に登録する
2. AJS01：ユーザーマッピング（jp1admin:*:root）、20241・20243・20306/tcp、実行エージェント DB01・WEB01・AP01
3. ユニット定義：ジョブグループ /MINATO に、ジョブネット NIGHTLY（DBBKUP（DB01、batch）→ LOGARC（WEB01）、DBBKUP → EXPORT（AP01 の PC ジョブ））
4. 即時実行（ajsentry -n）で動きを確かめ、そのあと毎日 2:00 の計画実行にする
5. JP1IM1 の構成定義に ajs01・db01・web01・ap01 を書いて配り、ジョブの異常終了が JP1/IM3 に届くことを確かめる。直して再実行（ajsrerun）し、計画実行に戻す

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ユーザーマッピング | DB01：jp1admin:ajs01:root,batch／WEB01：jp1admin:ajs01:root／AP01：jp1admin:ajs01:Administrator（先に jbsmkpass -u Administrator -p P@ssw0rd）／AJS01：jp1admin:*:root |
| ポート | AJS01：20241・20243・20306/tcp。DB01・WEB01：20242・20306/tcp。JP1IM1：20098/tcp |
| 実行エージェント | ajsagtadd -a DB01 -s db01／-a WEB01 -s web01／-a AP01 -s ap01 |
| ユニット | /MINATO（ty=g）／NIGHTLY（ty=n、sd=1,en、st=1,02:00、cy=1,(1,d)、ar=(f=DBBKUP,t=LOGARC)・ar=(f=DBBKUP,t=EXPORT)） |
| ジョブ | DBBKUP：ty=j、sc=/opt/batch/db_backup.sh、ex=DB01、un=batch／LOGARC：ty=j、sc=/opt/batch/log_archive.sh、ex=WEB01／EXPORT：ty=pj、sc=C:\Jobs\export.bat、ex=AP01 |
| 構成定義 | [jp1im1]／ajs01／db01／web01／ap01 → jbsrt_distrib -f |

### 進める順番

1. DB01・WEB01：jp1BsUmap.conf → jbsmkumap、ポート。AP01：jbsmkpass → jp1BsUmap.conf → jbsmkumap
2. AJS01：マッピング、ポート、ajsagtadd ×3 → ajsagtshow
3. AJS01：/root/ajs/nightly.txt に定義 → ajsdefine -F AJSROOT1 → ajsname -R・ajsprint で見る
4. ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY → ajsshow -R（JP1/AJS3 - View でも）→ DB01 の /backup、AP01 の C:\Export\sales.csv
5. ajsentry -F AJSROOT1 /MINATO/NIGHTLY（計画実行）→ ajsshow -s
6. JP1IM1：jbs_route.conf → jbsrt_distrib -f → わざと失敗させて（スクリプトの名前を変える）00004107 が届くのを見る → 戻して ajsrerun → 計画実行に戻す

### つまずきやすい点

- ジョブは「AJS01 の JP1 ユーザー jp1admin の依頼」を、実行先の JP1/Base がマッピングで OS ユーザーに置き換えて動かす。un= で指定した OS ユーザーが、実行先のマッピングに書いていないと起動失敗
- Windows の PC ジョブは、OS ユーザーのパスワードを JP1/Base に登録（jbsmkpass）してから。パスワードを変えたら登録しなおす
- 実行エージェントの「名前」（ajsagtadd -a）と「ホスト」（-s）は別。ジョブの ex= には名前を書く
- AJS01 → エージェント（20242）でジョブを渡し、エージェント → AJS01（20243）で終わったことを知らせる。片方でも閉じていると、起動失敗か「実行中のまま」
- 計画実行の登録中は、ジョブネットの定義を上書き（ajsdefine -f）できない。ajsleave してから

### 確認項目

- [ ] DB01 の jbsgetumap → jp1admin:ajs01:root,batch。AP01 → jp1admin:ajs01:Administrator
- [ ] AJS01 で ajsagtshow -a AP01 → HOST ap01、STATUS Ef
- [ ] ajsname -R /MINATO → /MINATO/NIGHTLY/DBBKUP・LOGARC・EXPORT
- [ ] ajsentry -n → ajsshow -R ですべて正常終了。DB01 の /backup に batch の持ち物のバックアップ、AP01 の C:\Export\sales.csv
- [ ] ajsshow -s /MINATO/NIGHTLY → 計画実行、次は 02:00
- [ ] スクリプトをなくして即時実行 → DBBKUP が起動失敗、NIGHTLY は異常検出終了、JP1IM1 に 00004107 Error（DBBKUP）と 00004104
- [ ] 戻して ajsrerun → 正常終了。計画実行に戻して 02:00

<!--SEC 165-->
## お題 165 JP1/AJS3 の起動条件・リカバリー・再実行

時刻ではなく「売上ファイルが置かれたら」動くジョブネットを作ります。取り込みが失敗したら、悪いファイルを別の場所によける後始末（リカバリージョブ）を動かし、直したら失敗したところから再実行します。終わらないジョブは強制終了します。

### 機器と配線

機器：お題 164 の仕上がり（実行エージェント DB01・WEB01、ユーザーマッピング、JP1/IM3 への転送）の JP1IM1（10.165.10.10）・AJS01（.11）・DB01（.21）・WEB01（.22）。DB01 に /opt/batch/import.sh（/data/in/sales.csv を取り込み /data/done へ。NG の行があると終了コード 1）・recover.sh（/data/in/sales.csv を /data/error へ）・long.sh（300 秒かかる）、WEB01 に notify.sh。

### 要件

1. ジョブネット /MINATO/SALES：起動条件 .CONDITION（DB01 の /data/in/sales.csv の作成を 10 秒ごとに監視）、IMPORT（DB01・batch）→ NOTIFY（WEB01）、IMPORT が異常終了したらリカバリージョブ RECOVER（DB01・batch）
2. 起動条件付きで登録して、ファイルを置くと動く
3. NG の入ったファイル → IMPORT が異常 → RECOVER がファイルを /data/error によける。JP1/IM3 に 00004107
4. 直してから ajsrerun で再実行する
5. 時間のかかるジョブ（LONGJOB/SUM、long.sh）を強制終了する（ajskill）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| SALES | ty=n、ar=(f=IMPORT,t=NOTIFY)・ar=(f=IMPORT,t=RECOVER) |
| .CONDITION | ty=rc、WATCH（ty=flwj、flwf="/data/in/sales.csv"、flwc=c（作成）、flwi=10、ex="DB01"） |
| IMPORT | ty=j、sc="/opt/batch/import.sh"、ex="DB01"、un="batch" |
| NOTIFY | ty=j、sc="/opt/batch/notify.sh"、ex="WEB01" |
| RECOVER | ty=rj（リカバリージョブ）、sc="/opt/batch/recover.sh"、ex="DB01"、un="batch" |
| LONGJOB | ty=n、SUM（ty=j、sc="/opt/batch/long.sh"、ex="DB01"、un="batch"） |
| 登録 | ajsentry -F AJSROOT1 -c /MINATO/SALES（起動条件付き） |

### 進める順番

1. /root/ajs/sales.txt（unit=MINATO の下に SALES）→ ajsdefine → ajsprint
2. ajsentry -c → ajsshow -R（起動条件 監視中）→ DB01 で echo … > /data/in/sales.csv、chown batch:batch
3. NG,9999 のファイル → ajsshow -R（IMPORT 異常検出終了・RECOVER 正常終了）→ /data/error → jcoevtreport
4. 正しいファイルを置く → ajsrerun -F AJSROOT1 /MINATO/SALES
5. LONGJOB を定義（-d /MINATO）→ ajsentry -n → ajsshow -R（実行中）→ ajskill → 強制終了

### つまずきやすい点

- 起動条件は ajsentry -c で登録したときだけ見張る。-n（即時実行）は条件を見ずにすぐ 1 回動いて終わり
- ファイルの「作成」の監視は、見張り始めたときにすでにあるファイルでは成立しない（一度なくなって、また作られたら成立）
- リカバリージョブ（ty=rj）は、前のジョブが異常終了したときだけ動く。ふつうのジョブ（ty=j）にすると、正常終了のときに動き、異常のときは動かない
- ajsrerun は、異常終了したジョブから動かしなおす（-t などで変えられる）
- ジョブが「実行中」のまま終わらないときは、実行先でスクリプトが終わっているかと、終わったことを知らせる 20243/tcp を見る

### 確認項目

- [ ] ajsname -R /MINATO → /MINATO/SALES/IMPORT・NOTIFY・RECOVER
- [ ] ファイルを置く → ajsshow -R に「起動条件 監視中（成立 1 回）」、IMPORT・NOTIFY 正常終了、RECOVER 未実行終了。/data/done に sales_…
- [ ] NG のファイル → IMPORT 異常検出終了（戻り値 1）、RECOVER 正常終了、/data/error に sales_…、JP1IM1 に 00004107（IMPORT）
- [ ] 直して ajsrerun → 正常終了
- [ ] LONGJOB を ajskill → 強制終了

<!--SEC 166-->
## お題 166 JP1/AJS3 のカレンダーと実行エージェントグループ

会社の休業日（土日・年末年始）を守るスケジュールと、同じ処理ができる 2 台の Web サーバーへジョブを振り分ける実行エージェントグループを作ります。休業日に当たったときに「動かさない」「前の運用日にずらす」の違い、優先度と同時実行数で振り分けが決まることを確かめます。

### 機器と配線

機器：JP1IM1（10.166.10.10）、AJS01（.11）、WEB01（.21）・WEB02（.22）（JP1/AJS3 - Agent、/opt/batch/report.sh は 30 秒かかるレポート）。実行エージェント WEB01・WEB02 は登録済みです。

### 要件

1. ジョブグループ /MINATO のカレンダー：土日と 2026/12/29〜2027/1/3 が休業日、2026/12/26（土）は臨時の運用日
2. DAILY：毎日 7:00（休業日は実行しない）。MONTHLY：毎月第 1 運用日の 6:00。WEEKLY：毎週金曜 18:00（休業日なら前の運用日へ、ずらすのは 3 日まで）
3. 実行エージェントグループ WEBGRP（WEB01 優先度 16・WEB02 優先度 8）。WEB01 の同時実行数は 1
4. REPORT（3 つのジョブ R1〜R3、どれも WEBGRP）を動かして、振り分けを見る
5. WEB01 を保留（受付配信制限）にすると、WEB02 だけに配られる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| カレンダー | /MINATO：cl=sa・cl=su・cl=2026/12/29〜2027/1/3（1 日ずつ）、op=2026/12/26 |
| DAILY | sd=1,en、st=1,07:00、cy=1,(1,d)、sh=1,ca（休業日は実行しない）、DJOB（report.sh daily、ex=WEBGRP） |
| MONTHLY | sd=1,*1（第 1 運用日）、st=1,06:00、MJOB（report.sh monthly、ex=WEBGRP） |
| WEEKLY | sd=1,fr、st=1,18:00、sh=1,be（前の運用日）、shd=1,3、WJOB（report.sh weekly、ex=WEBGRP） |
| REPORT | R1・R2・R3（report.sh part1〜3、ex=WEBGRP） |
| WEBGRP | ajsagtadd -g WEBGRP -l WEB01:16,WEB02:8 |
| WEB01 | ajsagtalt -a WEB01 -c 00:00-00:00=1（同時実行数 1） |

### 進める順番

1. ajsagtalt -a WEB01 -c … → ajsagtadd -g WEBGRP … → ajsagtshow -g WEBGRP
2. /root/ajs/cal.txt → ajsdefine → DAILY・MONTHLY・WEEKLY を ajsentry（計画実行）→ ajsshow -s、JP1/AJS3 - View のマンスリー
3. ajsentry -n /MINATO/REPORT → ajsagtshow -a WEB01・WEB02（実行中の数）
4. 終わったら ajsagtalt -a WEB01 -t h → もう一度 REPORT → WEB02 だけ → ajsagtalt -a WEB01 -t e

### つまずきやすい点

- カレンダーはジョブグループに書き、その下のジョブネットが使う。cl が休業日、op が運用日（土曜でも動かす日）
- sh（振り替え）：ca は休業日なら実行しない、be は前の運用日、af は後の運用日。shd は何日までずらしてよいか。年末年始のように休業日が続くと、shd が小さいとずらせずに実行しない
- *1 は「第 1 運用日」。1 月は 1/1〜1/3 が休業日なので 1/4（月）
- グループは優先度の高いエージェントから、同時実行数が空いていれば配る。いっぱいなら次のエージェント、全部いっぱいなら待つ。保留（Hd）や接続できない（Uc）エージェントは飛ばす

### 確認項目

- [ ] ajsagtshow -g WEBGRP → WEB01 PRIORITY 16・WEB02 PRIORITY 8。ajsagtshow -a WEB01 → 00:00-00:00=1
- [ ] ajsshow -s /MINATO/MONTHLY → 2026/12/01 06:00（火）・2027/01/04 06:00（月）
- [ ] ajsshow -s /MINATO/WEEKLY → 2026/12/04 18:00（金）から毎週金曜
- [ ] REPORT を即時実行 → WEB01 で 1 つ、WEB02 で 2 つが実行中
- [ ] WEB01 を保留にして REPORT → WEB01 は 0、WEB02 で 3 つ。保留を戻すと STATUS Ef

<!--SEC 167-->
## お題 167 JP1/PFM の性能監視

CPU やディスクの使い方を JP1/PFM で見張ります。各サーバーの PFM - Agent が性能データを集めて PFM - Manager（PFM01）に届け、しきい値（アラーム）を超えたら JP1 イベントを出して JP1/IM3 に知らせます。用意された監視テンプレートを使うほか、自分のアラームテーブルを定義ファイルで作ります。

### 機器と配線

機器：JP1IM1（10.167.10.10）、PFM01（.11、JP1/PFM - Manager と Web Console）、WEB01（.21）・DB01（.22）（Rocky Linux 9、PFM - Agent for Platform（UNIX））、AP01（.31、Windows、PFM - Agent for Platform（Windows））。エージェントの接続先はまだ決めていません。

### 要件

1. PFM01：22285/tcp（Name Server）を開ける
2. エージェント（WEB01・DB01・AP01）を PFM01 につなぐ（jpcconf mgrhost define -host pfm01。サービスを止めてから）。jpctool service list で Active
3. アラームテーブル MINATO UNIX を定義ファイルで取り込む：CPU High（CPU % 90 で異常・70 で警告、3 回のうち 2 回、JP1 イベント 00000301）と Disk Free（/boot 以外のファイルシステムの空き 5120 MB で異常・10240 MB で警告、00000302）
4. 関連付け：MINATO UNIX を WEB01・DB01、監視テンプレート PFM UNIX Template Alarms [CPU] 09.00 を DB01 に追加、PFM Windows Template Alarms [CPU] 09.00 を AP01
5. JP1/IM3 へ：構成定義（pfm01・web01・db01・ap01）、WEB01・DB01 の forward に 00000301・00000302（正常に戻った通知（Information）も送るため）
6. stress-ng で CPU、fallocate でディスクを試し、異常と回復のイベントが届くことを確かめる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| 接続先 | jpcspm stop -key all → jpcconf mgrhost define -host pfm01 [-y] → jpcspm start -key all |
| サービス ID | UA1web01・UA1db01（UNIX）、TA1ap01（Windows） |
| MINATO UNIX（共通） | Alarm Definition File Version=0002、Product=U8.0、Alarm Table Name=MINATO UNIX、Active Alarm=Y、Monitoring Regularly=Y、JP1 Event=Y、Action Handler=LOCAL、Message=%MTS、Switch Alarm Level=Y |
| CPU High | Message Text="CPU is at %CVS% utilization"、Damping=Y、Damping Count=2/3、Condition=PI_KERNELMODE_USERMODE_PERCENT>=90,70、Event ID=301 |
| Disk Free | Message Text="Disk Space(%CVS1) = %CVS2 MB"、Damping=N、Condition=PD_FSL_FILESYSTEM_NAME<>/boot,/boot と PD_FSL_TOTAL_MBYTES_FREE<5120,10240、Event ID=302 |
| 取り込み | jpctool alarm check -f ファイル → jpctool alarm import -f ファイル -y |
| 関連付け | jpctool alarm bind -key UNIX -table "MINATO UNIX" -id UA1web01（UA1db01 も）、-table "PFM UNIX Template Alarms [CPU] 09.00" -id UA1db01 -add、-key Windows -table "PFM Windows Template Alarms [CPU] 09.00" -id TA1ap01 |
| forward（WEB01・DB01） | to-upper／E.SEVERITY IN Emergency Alert Critical Error Warning／OR／B.ID IN 00000301 00000302／end-to |

### 進める順番

1. PFM01：firewall-cmd で 22285/tcp
2. WEB01・DB01・AP01：jpcspm stop → jpcconf mgrhost define → jpcspm start → PFM01 で jpctool service list -id "*"
3. PFM01：/root/pfm/minato_unix.txt → jpctool alarm check → import → jpctool alarm list
4. jpctool alarm bind ×4 → jpctool alarm list -key UNIX（関連付け）。PFM - Web Console の［アラーム階層］でも
5. 20306/tcp（PFM01・WEB01・DB01）、JP1IM1 の構成定義 → jbsrt_distrib -f、WEB01・DB01 の forward → jevreload
6. WEB01 で stress-ng --cpu 2 --timeout 25s & → 40 秒待つ → jcoevtreport。DB01 で fallocate -l 12G /var/tmp/big → rm

### つまずきやすい点

- jpcconf mgrhost define は、そのサーバーの PFM のサービスを止めてから（jpcspm stop -key all）
- アラームの JP1 イベントは、Action Handler=LOCAL なので「エージェントのサーバー」（WEB01・DB01）の JP1/Base から出る。だから転送設定はエージェントのサーバーの forward
- 正常に戻った通知は Information。Warning 以上だけを送る forward では届かない（00000301 を ID で足す）
- Damping Count=2/3 は「3 回の収集のうち 2 回で超えたら」。1 回だけの山では鳴らない
- 監視テンプレートはそのままでは変えられない。変えたいときは自分のアラームテーブルを作る。アラームは active／inactive を切り替えられる

### 確認項目

- [ ] PFM01 で firewall-cmd --list-ports → 22285/tcp
- [ ] jpctool service list -id "*" → UA1web01・UA1db01・TA1ap01 が Active
- [ ] jpctool alarm list -key UNIX -table "MINATO UNIX" → CPU High・Disk Free、JP1 イベント 00000301
- [ ] jpctool alarm list -key UNIX → MINATO UNIX の関連付け UA1web01, UA1db01、[CPU] の関連付け UA1db01
- [ ] WEB01 で stress-ng → JP1IM1 に 00000301 Error（CPU is at …）、終わると 00000301 Information
- [ ] DB01 で fallocate -l 12G → 00000302 Error（Disk Space(/)）、消すと 00000302 Information

<!--SEC 168-->
## お題 168 JP1/NNMi の応用（ノードグループ・管理モード・インシデントの設定）

JP1/NNMi はネットワーク機器とサーバーを ping と SNMP で見張り、問題をインシデントにします。すべてを JP1/IM3 に上げると多すぎるので、ネットワーク機器だけを上げるように絞り、保守で止める機器はその間見張らないようにし、うるさいインシデントは作らないようにします。

### 機器と配線

機器：GW-RT（10.168.10.1・20.1・30.1）、SW-SRV（10.168.10.2）、SW-FL1（1F、10.168.20.2）、SW-FL2（2F、10.168.30.2）、JP1IM1（10.168.10.10）、NNMI1（10.168.10.12、JP1/NNMi、検出済み、インシデントを JP1IM1 へ転送）、WEB01（.21）・DB01（.22）（SNMP なし、ping で監視）、PC-FL1・PC-FL2。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 | SW-SRV | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/1 | SW-FL1 | GigabitEthernet0/1 |
| 3 | GW-RT | GigabitEthernet0/2 | SW-FL2 | GigabitEthernet0/1 |
| 4 | SW-SRV | FastEthernet0/1〜0/4 | JP1IM1・NNMI1・WEB01・DB01 | Ethernet0 |
| 5 | SW-FL1・SW-FL2 | FastEthernet0/1 | PC-FL1・PC-FL2 | Ethernet0 |

### 要件

1. ノードグループ：ネットワーク機器（カテゴリ ルーター・スイッチ）、サーバー（カテゴリ サーバー、10.168.10.0/24）
2. JP1 イベント転送を、ノードグループ「ネットワーク機器」のインシデントだけにする（サーバーの障害は NNMi の中で見る）
3. インシデントの設定：CiscoConfigManEvent（設定変更のトラップ）を無効、SNMPLinkDown を重要警戒域に
4. SW-FL2 の保守：管理モードを OUTOFSERVICE（サービス停止中）、GW-RT の Gi0/2 も管理対象外にしてから電源を切る → インシデントが出ない → 戻して MANAGED
5. JP1/IM3：監視ツリーに NNMi のノードを出し、SW-FL1 の障害が JP1 に届き、戻ると回復の通知が来る

### パラメータシート

| 項目 | 値 |
| --- | --- |
| ノードグループ | ネットワーク機器：カテゴリ ルーター・スイッチ／サーバー：カテゴリ サーバー、IP 10.168.10.0/24 |
| JP1 イベント転送 | 転送先 jp1im1、最小の重大度 警戒域、ノードグループ ネットワーク機器 |
| インシデントの設定 | CiscoConfigManEvent：無効／SNMPLinkDown：重要警戒域 |
| 管理モード | nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode OUTOFSERVICE（戻すのは -mode MANAGED） |
| インタフェース | GW-RT の GigabitEthernet0/2：管理対象外（ノードの画面のインタフェースの表） |
| ログイン | NNMi system／system、IM - View jp1admin／jp1admin |

### 進める順番

1. NNMi コンソールの［ノードグループ］で 2 つ追加 →［JP1 イベント転送］でノードグループを選んで保存
2. ［インシデントの設定］で CiscoConfigManEvent の有効を外し、SNMPLinkDown の重大度を変える
3. DB01 の電源を切る → NNMi にはインシデント、JP1IM1 には来ない。SW-FL1 の設定を変える → インシデントにならない（nnmtrapdump.ovpl）
4. nnmmanagementmode.ovpl で SW-FL2 を OUTOFSERVICE、GW-RT の Gi0/2 を管理対象外 → 電源を切る → 何も出ない → 戻す
5. SW-FL1 の電源を切る → IM - View に 00004100 Critical（NodeDown）→ 監視ツリー → 戻す → 00004101 Information

### つまずきやすい点

- OUTOFSERVICE のノードは状態が「無効」になり、ポーリングもインシデントも止まる。保守が終わったら MANAGED に戻さないと、本当の障害も見逃す
- 機器を止めると、隣の機器のインタフェースのダウン（GW-RT の Gi0/2）もインシデントになる。保守の前に、隣のインタフェースも管理対象外にする
- JP1 への転送は「最小の重大度」と「ノードグループ」の両方を満たすものだけ。インシデントの重大度を下げると、転送されなくなったり、IM - View で目立たなくなったりする
- ノードグループの条件は「カテゴリ」と「IP の範囲」など。条件を書き換えると、メンバーがすぐ変わる

### 確認項目

- [ ] nnmtopodump.ovpl -type node -u system -p system → GW-RT・SW-FL2・web01 などが並ぶ
- [ ] DB01 の電源を切る → NNMi に db01 の NodeDown、JP1IM1 の jcoevtreport に db01 はない
- [ ] SW-FL1 の設定を変える → nnmtrapdump.ovpl に「インシデントの設定で無効（CiscoConfigManEvent）」
- [ ] SW-FL2 を OUTOFSERVICE にして電源を切る → JP1IM1 に SW-FL2・Gi0/2 のイベントなし。戻して MANAGED
- [ ] SW-FL1 の電源を切る → JP1IM1 に 00004100 Critical（NodeDown）、戻すと 00004101 Information。NNMi の SW-FL1 は正常域

<!--SEC 169-->
## お題 169 JP1 の総合演習と冗長化の確認

JP1/IM3・JP1/AJS3・JP1/PFM・JP1/NNMi の 4 つをつなぎ、夜間バッチ・性能・ネットワークをまとめて見張ります。バッチが一時的に失敗したら JP1/IM3 の自動アクションで再実行し、Web サーバーが 1 台止まっても処理は残りの 1 台で続き、マネージャーが止まっている間のイベントは再開後に届くことを確かめます。

### 機器と配線

機器：GW-RT（10.169.10.1）、SW-SRV（.2）、JP1IM1（.10）、AJS01（.11）、PFM01（.12）、NNMI1（.13）、WEB01（.21）・WEB02（.22）・DB01（.23）（JP1/Base・JP1/AJS3 - Agent・PFM - Agent）。構成定義・ポート・ユーザーマッピング（AJS3 のジョブ用）・PFM のエージェントの登録までは済んでいます。DB01 の /opt/batch/db_backup.sh は、/backup/STOP があると 1 回だけ失敗します（ディスクが混んでいる想定）。

### 要件

1. AJS3：実行エージェントグループ WEBGRP（WEB01 16・WEB02 8）、/MINATO/NIGHTLY（DBBKUP（DB01・batch）→ REPORT（WEBGRP））を毎日 2:00
2. PFM：/root/pfm/minato_unix.txt（MINATO UNIX）を取り込み、WEB01・WEB02・DB01 に関連付け。WEB01・WEB02・DB01 の forward に 00000301（正常に戻った通知も）
3. JP1/IM3 の自動アクション RERUN-NIGHTLY：NIGHTLY のジョブが異常終了（00004107）したら、AJS01 で ajsrerun（AJS01 に jp1admin:jp1im1:root のマッピング）。抑止 600 秒（再実行は 1 回だけ）
4. 監視ツリーで 4 製品をまとめて見る
5. 冗長化の確認：JP1IM1 の停止中のイベントが再開後に届く、WEB01 が止まっても REPORT は WEB02 で動く、PFM01 を止めて再開するとエージェントがつながりなおす
6. 最後に NIGHTLY を計画実行に戻す

### パラメータシート

| 項目 | 値 |
| --- | --- |
| WEBGRP | ajsagtadd -g WEBGRP -l WEB01:16,WEB02:8 |
| NIGHTLY | sd=1,en、st=1,02:00、cy=1,(1,d)、ar=(f=DBBKUP,t=REPORT)。DBBKUP：sc=/opt/batch/db_backup.sh、ex=DB01、un=batch／REPORT：sc=/opt/batch/report.sh、ex=WEBGRP |
| PFM | jpctool alarm import -f /root/pfm/minato_unix.txt -y、bind -key UNIX -table "MINATO UNIX" -id UA1web01・UA1web02・UA1db01 |
| forward（WEB01・WEB02・DB01） | to-upper／E.SEVERITY IN Emergency Alert Critical Error Warning／OR／B.ID IN 00000301／end-to |
| RERUN-NIGHTLY | aid 1、eid 00004107、cnd E.ROOT_OBJECT_NAME IN /MINATO/NIGHTLY、usr jp1admin、hst ajs01、cmd /opt/jp1ajs2/bin/ajsrerun -F AJSROOT1 /MINATO/NIGHTLY、det 600 |
| AJS01 のマッピング | jp1admin:ajs01:root（ジョブ用）に jp1admin:jp1im1:root を足す |

### 進める順番

1. AJS01：ajsagtadd -g → nightly.txt → ajsdefine → ajsentry → ajsshow -s
2. PFM01：import → bind ×3。WEB01・WEB02・DB01：forward → jevreload
3. AJS01：マッピングに 1 行 → jbsmkumap。JP1IM1：actdef.conf → jcamakea → jcachange
4. DB01 で touch /backup/STOP → NIGHTLY を即時実行 → DBBKUP が失敗 → 自動で再実行 → 正常終了（jcashowa）
5. IM - View の［監視ツリー］で生成
6. JP1IM1 で jbs_stop → WEB01 で jevsend → jbs_start・jco_start → 届く
7. WEB01 の電源を切る → NIGHTLY を即時実行 → REPORT は WEB02（/opt/batch/report.log）→ 戻す
8. PFM01 で jpcspm stop -key all → start → service list で Active → NIGHTLY を計画実行に戻す

### つまずきやすい点

- 自動アクションの hst ajs01 で動くコマンドは、AJS01 の JP1/Base が「依頼元 jp1im1」のマッピングで OS ユーザーにする。ジョブ用の jp1admin:ajs01:root だけでは足りない
- E.ROOT_OBJECT_NAME は JP1/AJS3 のイベントの拡張属性（ルートジョブネットの名前）
- 届かなかったイベントは、発生したサーバーの JP1/Base が forward-limit（既定 86400 秒）のあいだ再送する
- グループの中の接続できないエージェント（Uc）は、しばらく飛ばされる。グループではなくエージェントを ex= に書くと、そのエージェントが止まったら起動失敗

### 確認項目

- [ ] ajsshow -s /MINATO/NIGHTLY → 計画実行、02:00
- [ ] jpctool service list -id "UA*" → UA1web01・UA1web02・UA1db01 Active。MINATO UNIX の関連付け UA1web01, UA1web02, UA1db01
- [ ] AJS01 の jbsgetumap → jp1admin:jp1im1:root
- [ ] /backup/STOP を置いて NIGHTLY を即時実行 → jcashowa に RERUN-NIGHTLY（ajs01）、ajsshow -R で正常終了
- [ ] JP1IM1 の jbsrt_get → ajs01・pfm01・db01 など。監視ツリーに 4 製品

### 冗長化の確認

冗長化の確認は「障害試験」として試験項目一覧に載せています（JP1IM1 の停止中のイベント、WEB01 の停止と REPORT、PFM01 の停止と再開、GW-RT の障害）。
