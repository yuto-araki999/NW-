
## 解答例 お題 161 JP1/Base と JP1/IM3 の基本

1. ポートを開ける（JP1IM1：20098/tcp、WEB01・WEB02：20306・20238/tcp）

JP1IM1：

```
firewall-cmd --add-port=20098/tcp --permanent
firewall-cmd --reload
```

WEB01・WEB02（どちらも同じ）：

```
firewall-cmd --add-port=20306/tcp --add-port=20238/tcp --permanent
firewall-cmd --reload
```

確認：

```
JP1IM1# firewall-cmd --list-ports
WEB01# firewall-cmd --list-ports
```

2. 構成定義（jbs_route.conf）を作って配る

JP1IM1：

```
cat > /etc/opt/jp1base/conf/route/jbs_route.conf <<'EOF'
[jp1im1]
web01
web02
ap01
EOF
jbsrt_distrib      # 「Do you want to distribute …? [Y/N]」に y
```

確認：

```
JP1IM1# jbsrt_get
WEB01# jbsrt_get
AP01> jbsrt_get
```

3. エージェントの転送設定（Warning 以上と 00000201 を上位へ）

WEB01・WEB02（どちらも同じ）：

```
cat > /etc/opt/jp1base/conf/event/servers/default/forward <<'EOF'
to-upper
E.SEVERITY IN Emergency Alert Critical Error Warning
OR
B.ID IN 00000201
end-to
EOF
jevreload
```

AP01：

```
Set-Content -Path 'C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward' -Value @('to-upper','E.SEVERITY IN Emergency Alert Critical Error Warning','OR','B.ID IN 00000201','end-to')
jevreload
```

確認：

```
WEB01# cat /etc/opt/jp1base/conf/event/servers/default/forward
AP01> Get-Content 'C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward'
```

4. jevsend で確かめる

WEB01：

```
jevsend -i 201 -m 'nightly batch started' -e SEVERITY=Information
jevsend -i 999 -m 'debug message' -e SEVERITY=Information
jevsend -i 101 -m 'disk usage 85%' -e SEVERITY=Warning
```

WEB02：

```
jevsend -i 102 -m 'httpd error' -e SEVERITY=Error
```

AP01：

```
jevsend -i 103 -m 'order service error' -e SEVERITY=Error
```

（2 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep -v ^通番
JP1IM1# jcoevtreport | grep -c 00000999
```

5. 対処状況（IM - View と jcochstat）

JP1IM1：

```
jcochstat -k PROCESSING -n 1
jcochstat -k PROCESSED -n 2,3
```

確認：

```
JP1IM1# jcoevtreport | grep -E '^(1|2|3),'
```

考え方：イベントは「発生したサーバー → 転送設定（forward）→ 構成定義で決めた上位」の順に流れます。構成定義はマネージャーで書いて配り、転送の条件は各サーバーで決めます。届かないときは、発生したサーバーの jevexport（自分の DB にある？）→ forward → jbsrt_get の順に見ます。


## 解答例 お題 162 ログの監視（ログファイルトラップとイベントログトラップ）

1. WEB01：アプリのログを監視する（APPLOG）

WEB01：

```
cat > /etc/opt/jp1base/conf/event/applog.conf <<'EOF'
FILETYPE=SEQ
MARKSTR="DEBUG"
ACTDEF=<Error>00000111 "ERROR"
ACTDEF=<Warning>00000112 "WARN"
EOF
jevlogstart -a APPLOG -f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log
```

確認：

```
WEB01# jevlogstat
```

2. 再起動しても続くように（jevlog_start.conf）

WEB01：

```
echo 'START_OPT=APPLOG:-f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log' >> /etc/opt/jp1base/conf/event/jevlog_start.conf
reboot
```

（2 秒ほど待つ）

確認：

```
WEB01# jevlogstat
```

3. DB01：/var/log/messages の minato-db の ERROR

DB01：

```
cat > /etc/opt/jp1base/conf/event/dblog.conf <<'EOF'
FILETYPE=SEQ
ACTDEF=<Error>00000121 "minato-db.*ERROR"
EOF
jevlogstart -a DBLOG -f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages
echo 'START_OPT=DBLOG:-f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages' >> /etc/opt/jp1base/conf/event/jevlog_start.conf
```

確認：

```
DB01# jevlogstat
```

4. AP01：イベントログトラップ（MinatoApp のエラー → 00000131）

AP01：

```
Set-Content -Path 'C:\Program Files\HITACHI\JP1Base\conf\event\ntevent.conf' -Value @('retry-times 3','retry-interval 3','filter "Application" id=00000131','type Error','source ''MinatoApp''','end-filter')
Set-Service JP1_Base_Evtrap -StartupType Automatic
Start-Service JP1_Base_Evtrap
```

確認：

```
AP01> Get-Service JP1_Base_Evtrap
```

5. 確かめる（4 種類のイベントが JP1/IM3 に届き、DEBUG と情報は届かない）

WEB01：

```
echo '2026-11-29 10:00:01 ERROR payment api timeout' >> /opt/minato/logs/app.log
echo '2026-11-29 10:00:02 WARN  slow response 3200ms' >> /opt/minato/logs/app.log
echo '2026-11-29 10:00:03 DEBUG ERROR retry=1' >> /opt/minato/logs/app.log
```

DB01：

```
logger -t minato-db 'ERROR tablespace USERS is 95% full'
logger -t minato-db 'INFO checkpoint done'
```

AP01：

```
eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: timeout'
eventcreate /t ERROR /id 501 /so OtherApp /l APPLICATION /d 'other app error'
```

（4 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep -v ^通番
JP1IM1# jcoevtreport | grep -c 'retry=1'
JP1IM1# jcoevtreport | grep -c 'other app'
```

考え方：ログファイルトラップは「始めてからあとに書かれた行」だけを見ます。ACTDEF は上から順に比べ、最初に合った行の ID と重大度になります。MARKSTR に合う行は捨てます。再起動しても続けるものは jevlog_start.conf、Windows のイベントログトラップはサービスのスタートアップの種類に気をつけます。


## 解答例 お題 163 JP1/IM3 の統合監視

1. ユーザーマッピング（WEB01・WEB02・JP1IM1）

WEB01・WEB02・JP1IM1（すべて同じ）：

```
echo 'jp1admin:jp1im1:root' >> /etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf
jbsmkumap
```

確認：

```
WEB01# jbsgetumap
JP1IM1# jbsgetumap
```

2. 自動アクション（httpd の再起動とメール）

JP1IM1：

```
cat > /etc/opt/jp1cons/conf/action/actdef.conf <<'EOF'
DESC_VERSION=4
act RESTART-HTTPD
    cmt httpd が止まったら登録ホストで再起動する
    aid 1
    eid 00000141
    cnd
        B.SOURCESERVER IN web01 web02
    end-cnd
    usr jp1admin
    hst $EVHOST
    cmd systemctl restart httpd; systemctl is-active httpd
    det 300
end-act
act MAIL-OPS
    prm 1
    cmt Error 以上を運用担当にメール
    aid 2
    eid *
    cnd
        E.SEVERITY IN Emergency Alert Critical Error
    end-cnd
    usr jp1admin
    cmd echo "$EVMSG" | mail -s "[JP1] $EVSEV $EVHOST $EVID" ops
end-act
EOF
jcamakea
jcachange
```

確認：

```
JP1IM1# jcastatus
```

3. 確かめる（WEB01 の httpd を止めて 00000141）

WEB01：

```
systemctl stop httpd
jevsend -i 141 -m 'httpd stopped' -e SEVERITY=Error
```

（3 秒ほど待つ）

確認：

```
WEB01# systemctl is-active httpd
JP1IM1# jcashowa
JP1IM1# mail -H -f /var/spool/mail/ops
```

4. 重大度変更（AP01 の OrderExport を Critical に）

JP1IM1：

```
jcoimdef -chsev ON
/etc/opt/jp1cons/jco_stop
/etc/opt/jp1cons/jco_start
cat > /etc/opt/jp1cons/conf/chsev/jcochsev.conf <<'EOF'
DESC_VERSION=2
def ORDER-EXPORT
    cmt 受注の出力の失敗は致命的にする
    cnd
        B.ID IN 00000131
        B.MESSAGE SUBSTR OrderExport
    end-cnd
    sev Critical
end-def
EOF
jco_spmd_reload
```

AP01：

```
eventcreate /t ERROR /id 500 /so MinatoApp /l APPLICATION /d 'OrderExport failed: disk full'
eventcreate /t ERROR /id 502 /so MinatoApp /l APPLICATION /d 'Invoice print failed'
```

（3 秒ほど待つ）

確認：

```
JP1IM1# jcoimdef
JP1IM1# jcoevtreport | grep 00000131
```

5. 繰り返しイベント（WEB01 の 00000112 をまとめる）

JP1IM1：

```
jcoimdef -storm ON
/etc/opt/jp1cons/jco_stop
/etc/opt/jp1cons/jco_start
```

画面：IM - View の［繰り返しイベント］で条件 WEB01-WARN（ID 00000112・登録ホスト web01・終了監視時間 300 秒）を追加

WEB01：

```
for i in 1 2 3 4 5; do echo "2026-11-29 10:1$i:00 WARN slow response" >> /opt/minato/logs/app.log; done
```

（4 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep 00000112
```

6. 監視ツリーと対処状況

画面：IM - View の［監視ツリー］で「構成情報からツリーを生成」

画面：監視ツリーの web01 を押してモニタに出し、全部選んで［対処済み］

JP1IM1：

```
jcochstat -k PROCESSED -n 1
```

確認：

```
JP1IM1# jcoevtreport | grep web01 | grep -c 未対処
JP1IM1# jcoevtreport | grep '^1,'
```

考え方：自動アクションは「マネージャーが依頼 → 実行するサーバーの JP1/Base がマッピングで OS ユーザーに置き換えて動かす」の 2 段です。マッピングは実行する側に書きます。抑止（det）はアクションの定義ごとなので、ホストごとに分けたいときは定義を分けます。重大度変更の条件は、変える前のイベントで判定します。


## 解答例 お題 164 JP1/AJS3 の基本

1. 実行先：ユーザーマッピングとポート

DB01：

```
echo 'jp1admin:ajs01:root,batch' >> /etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf
jbsmkumap
firewall-cmd --add-port=20242/tcp --add-port=20306/tcp --permanent
firewall-cmd --reload
```

WEB01：

```
echo 'jp1admin:ajs01:root' >> /etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf
jbsmkumap
firewall-cmd --add-port=20242/tcp --add-port=20306/tcp --permanent
firewall-cmd --reload
```

AP01：

```
jbsmkpass -u Administrator -p P@ssw0rd
Add-Content -Path 'C:\Program Files\HITACHI\JP1Base\conf\user_acl\jp1BsUmap.conf' -Value 'jp1admin:ajs01:Administrator'
jbsmkumap
```

AJS01：

```
echo 'jp1admin:*:root' >> /etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf
jbsmkumap
firewall-cmd --add-port=20241/tcp --add-port=20243/tcp --add-port=20306/tcp --permanent
firewall-cmd --reload
ajsagtadd -a DB01 -s db01
ajsagtadd -a WEB01 -s web01
ajsagtadd -a AP01 -s ap01
```

確認：

```
DB01# jbsgetumap
AP01> jbsgetumap
AJS01# ajsagtshow -a AP01
```

2. ユニット定義と即時実行

AJS01：

```
mkdir -p /root/ajs
cat > /root/ajs/nightly.txt <<'EOF'
unit=MINATO,,jp1admin,;
{
    ty=g;
    unit=NIGHTLY,,jp1admin,;
    {
        ty=n;
        sd=1,en;
        st=1,02:00;
        cy=1,(1,d);
        ar=(f=DBBKUP,t=LOGARC);
        ar=(f=DBBKUP,t=EXPORT);
        unit=DBBKUP,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/db_backup.sh";
            ex="DB01";
            un="batch";
        }
        unit=LOGARC,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/log_archive.sh";
            ex="WEB01";
        }
        unit=EXPORT,,jp1admin,;
        {
            ty=pj;
            sc="C:\Jobs\export.bat";
            ex="AP01";
        }
    }
}
EOF
ajsdefine -F AJSROOT1 /root/ajs/nightly.txt
ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY
```

（4 秒ほど待つ）

確認：

```
AJS01# ajsname -F AJSROOT1 -R /MINATO
AJS01# ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY
DB01# ls -l /backup
AP01> Get-Content C:\Export\sales.csv
```

3. 毎日 2:00 の計画実行

AJS01：

```
ajsentry -F AJSROOT1 /MINATO/NIGHTLY
```

確認：

```
AJS01# ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY
```

4. JP1 イベントを JP1/IM3 へ（構成定義）

JP1IM1：

```
firewall-cmd --add-port=20098/tcp --permanent
firewall-cmd --reload
cat > /etc/opt/jp1base/conf/route/jbs_route.conf <<'EOF'
[jp1im1]
ajs01
db01
web01
ap01
EOF
jbsrt_distrib -f
```

DB01：

```
mv /opt/batch/db_backup.sh /opt/batch/db_backup.sh.org
```

AJS01：

```
ajsleave -F AJSROOT1 /MINATO/NIGHTLY
ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY
```

（4 秒ほど待つ）

確認：

```
AJS01# ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY
JP1IM1# jcoevtreport | grep 0000410
```

5. 直して再実行し、計画実行に戻す

DB01：

```
mv /opt/batch/db_backup.sh.org /opt/batch/db_backup.sh
```

AJS01：

```
ajsrerun -F AJSROOT1 /MINATO/NIGHTLY
```

（4 秒ほど待つ）

AJS01：

```
ajsleave -F AJSROOT1 /MINATO/NIGHTLY
ajsentry -F AJSROOT1 /MINATO/NIGHTLY
```

確認：

```
AJS01# ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY
```

考え方：ジョブは AJS01 → 実行エージェント（20242）で渡し、実行エージェント → AJS01（20243）で終わりを知らせます。どの OS ユーザーで動くかは、実行先のユーザーマッピング（un= を書いたらその OS ユーザーも）で決まります。PC ジョブは OS ユーザーのパスワードを JP1/Base に登録しておきます。


## 解答例 お題 165 JP1/AJS3 の起動条件・リカバリー・再実行

1. 起動条件付きのジョブネット SALES を定義する

AJS01：

```
mkdir -p /root/ajs
cat > /root/ajs/sales.txt <<'EOF'
unit=MINATO,,jp1admin,;
{
    ty=g;
    unit=SALES,,jp1admin,;
    {
        ty=n;
        ar=(f=IMPORT,t=NOTIFY);
        ar=(f=IMPORT,t=RECOVER);
        unit=.CONDITION,,jp1admin,;
        {
            ty=rc;
            unit=WATCH,,jp1admin,;
            {
                ty=flwj;
                flwf="/data/in/sales.csv";
                flwc=c;
                flwi=10;
                ex="DB01";
            }
        }
        unit=IMPORT,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/import.sh";
            ex="DB01";
            un="batch";
        }
        unit=NOTIFY,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/notify.sh";
            ex="WEB01";
        }
        unit=RECOVER,,jp1admin,;
        {
            ty=rj;
            sc="/opt/batch/recover.sh";
            ex="DB01";
            un="batch";
        }
    }
}
EOF
ajsdefine -F AJSROOT1 /root/ajs/sales.txt
ajsprint -F AJSROOT1 /MINATO/SALES
```

確認：

```
AJS01# ajsname -F AJSROOT1 -R /MINATO
```

2. 起動条件付きで登録して、ファイルを置く

AJS01：

```
ajsentry -F AJSROOT1 -c /MINATO/SALES
```

（4 秒ほど待つ）

DB01：

```
echo 2026-11-29,1200 > /data/in/sales.csv
chown batch:batch /data/in/sales.csv
```

（16 秒ほど待つ）

確認：

```
AJS01# ajsshow -F AJSROOT1 -R /MINATO/SALES
DB01# ls /data/done
```

3. NG の入ったファイル → IMPORT が異常 → RECOVER

DB01：

```
echo NG,9999 > /data/in/sales.csv
chown batch:batch /data/in/sales.csv
```

（16 秒ほど待つ）

確認：

```
AJS01# ajsshow -F AJSROOT1 -R /MINATO/SALES
DB01# ls /data/error
JP1IM1# jcoevtreport | grep 00004107
```

4. 直してから再実行する（ajsrerun）

DB01：

```
echo 2026-11-29,1300 > /data/in/sales.csv
chown batch:batch /data/in/sales.csv
```

AJS01：

```
ajsrerun -F AJSROOT1 /MINATO/SALES
```

（4 秒ほど待つ）

確認：

```
AJS01# ajsshow -F AJSROOT1 -R /MINATO/SALES
```

5. 時間のかかるジョブを強制終了（ajskill）

AJS01：

```
cat > /root/ajs/long.txt <<'EOF'
unit=LONGJOB,,jp1admin,;
{
    ty=n;
    unit=SUM,,jp1admin,;
    {
        ty=j;
        sc="/opt/batch/long.sh";
        ex="DB01";
        un="batch";
    }
}
EOF
ajsdefine -F AJSROOT1 -d /MINATO /root/ajs/long.txt
ajsentry -F AJSROOT1 -n /MINATO/LONGJOB
```

（3 秒ほど待つ）

AJS01：

```
ajsshow -F AJSROOT1 -R /MINATO/LONGJOB
ajskill -F AJSROOT1 /MINATO/LONGJOB
```

（3 秒ほど待つ）

確認：

```
AJS01# ajsshow -F AJSROOT1 -R /MINATO/LONGJOB
```

考え方：起動条件は ajsentry -c で登録したときだけ見張ります。ファイルの作成の監視は、見張り始めたあとに作られたファイルで成立します。リカバリージョブ（rj）は前のジョブが異常のときだけ動き、ajsrerun は失敗したジョブから動かしなおします。


## 解答例 お題 166 JP1/AJS3 のカレンダーと実行エージェントグループ

1. 実行エージェントグループ WEBGRP と WEB01 の同時実行数

AJS01：

```
ajsagtalt -a WEB01 -c 00:00-00:00=1
ajsagtadd -g WEBGRP -l WEB01:16,WEB02:8
```

確認：

```
AJS01# ajsagtshow -g WEBGRP
AJS01# ajsagtshow -a WEB01
```

2. カレンダーとスケジュール

AJS01：

```
mkdir -p /root/ajs
cat > /root/ajs/cal.txt <<'EOF'
unit=MINATO,,jp1admin,;
{
    ty=g;
    cl=sa;
    cl=su;
    cl=2026/12/29;
    cl=2026/12/30;
    cl=2026/12/31;
    cl=2027/1/1;
    cl=2027/1/2;
    cl=2027/1/3;
    op=2026/12/26;
    unit=DAILY,,jp1admin,;
    {
        ty=n;
        sd=1,en;
        st=1,07:00;
        cy=1,(1,d);
        sh=1,ca;
        unit=DJOB,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            prm="daily";
            ex="WEBGRP";
        }
    }
    unit=MONTHLY,,jp1admin,;
    {
        ty=n;
        sd=1,*1;
        st=1,06:00;
        unit=MJOB,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            prm="monthly";
            ex="WEBGRP";
        }
    }
    unit=WEEKLY,,jp1admin,;
    {
        ty=n;
        sd=1,fr;
        st=1,18:00;
        sh=1,be;
        shd=1,3;
        unit=WJOB,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            prm="weekly";
            ex="WEBGRP";
        }
    }
    unit=REPORT,,jp1admin,;
    {
        ty=n;
        unit=R1,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            prm="part1";
            ex="WEBGRP";
        }
        unit=R2,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            prm="part2";
            ex="WEBGRP";
        }
        unit=R3,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            prm="part3";
            ex="WEBGRP";
        }
    }
}
EOF
ajsdefine -F AJSROOT1 /root/ajs/cal.txt
ajsentry -F AJSROOT1 /MINATO/DAILY
ajsentry -F AJSROOT1 /MINATO/MONTHLY
ajsentry -F AJSROOT1 /MINATO/WEEKLY
```

確認：

```
AJS01# ajsshow -F AJSROOT1 -s /MINATO/MONTHLY
AJS01# ajsshow -F AJSROOT1 -s /MINATO/WEEKLY
```

3. REPORT を WEBGRP で動かして振り分けを見る

AJS01：

```
ajsentry -F AJSROOT1 -n /MINATO/REPORT
```

（3 秒ほど待つ）

確認：

```
AJS01# ajsagtshow -a WEB01
AJS01# ajsagtshow -a WEB02
```

4. WEB01 を保留にすると WEB02 だけ

（32 秒ほど待つ）

AJS01：

```
ajsagtalt -a WEB01 -t h
ajsentry -F AJSROOT1 -n /MINATO/REPORT
```

（3 秒ほど待つ）

確認：

```
AJS01# ajsagtshow -a WEB01
AJS01# ajsagtshow -a WEB02
```

5. 保留を戻す

（32 秒ほど待つ）

AJS01：

```
ajsagtalt -a WEB01 -t e
```

確認：

```
AJS01# ajsagtshow -a WEB01
AJS01# ajsshow -F AJSROOT1 -R /MINATO/REPORT
```

考え方：休業日はジョブグループのカレンダー（cl・op）で決め、休業日に当たったときの扱いはジョブネットの sh（ca 動かさない・be 前・af 後）と shd（何日までずらすか）で決めます。グループは優先度の高い順に、同時実行数が空いているエージェントへ配ります。


## 解答例 お題 167 JP1/PFM の性能監視

1. PFM01 のポート

PFM01：

```
firewall-cmd --add-port=22285/tcp --permanent
firewall-cmd --reload
```

確認：

```
PFM01# firewall-cmd --list-ports
```

2. エージェントをマネージャーにつなぐ

WEB01・DB01（どちらも同じ）：

```
jpcspm stop -key all
jpcconf mgrhost define -host pfm01 -y
jpcspm start -key all
```

AP01：

```
jpcspm stop -key all
jpcconf mgrhost define -host pfm01
jpcspm start -key all
```

（7 秒ほど待つ）

確認：

```
PFM01# jpctool service list -id "*"
```

3. 自分のアラームテーブル MINATO UNIX（CPU と /boot 以外のディスク）

PFM01：

```
cat > /root/pfm/minato_unix.txt <<'EOF'
Alarm Definition File Version=0002
Alarm Definition File Code=UTF-8
[Alarm Data]
[[General]]
Product=U8.0
Alarm Table Name=MINATO UNIX
Alarm Name="CPU High"
Message Text="CPU is at %CVS% utilization"
Check Value Exist=N
[[Advanced Setting]]
Active Alarm=Y
Regular Alarm=N
Evaluate All Data=N
Notify State=Alarm
Monitoring Regularly=Y
Damping=Y
Damping Count=2/3
[[Alarm Condition Expressions]]
Condition=PI_KERNELMODE_USERMODE_PERCENT>=90,70
[[Actions]]
E-mail=None
Command=None
SNMP=None
JP1 Event=Y
[[Action Definition JP1 Event]]
Event ID=301
Action Handler=LOCAL
Message=%MTS
Switch Alarm Level=Y
[[General]]
Product=U8.0
Alarm Table Name=MINATO UNIX
Alarm Name="Disk Free"
Message Text="Disk Space(%CVS1) = %CVS2 MB"
Check Value Exist=N
[[Advanced Setting]]
Active Alarm=Y
Regular Alarm=N
Evaluate All Data=N
Notify State=Alarm
Monitoring Regularly=Y
Damping=N
[[Alarm Condition Expressions]]
Condition=PD_FSL_FILESYSTEM_NAME<>/boot,/boot
Condition=PD_FSL_TOTAL_MBYTES_FREE<5120,10240
[[Actions]]
E-mail=None
Command=None
SNMP=None
JP1 Event=Y
[[Action Definition JP1 Event]]
Event ID=302
Action Handler=LOCAL
Message=%MTS
Switch Alarm Level=Y
EOF
jpctool alarm check -f /root/pfm/minato_unix.txt
jpctool alarm import -f /root/pfm/minato_unix.txt -y
```

確認：

```
PFM01# jpctool alarm list -key UNIX -table "MINATO UNIX"
```

4. 関連付け（UNIX は MINATO UNIX、AP01 は Windows のテンプレート）

PFM01：

```
jpctool alarm bind -key UNIX -table "MINATO UNIX" -id UA1web01
jpctool alarm bind -key UNIX -table "MINATO UNIX" -id UA1db01
jpctool alarm bind -key UNIX -table "PFM UNIX Template Alarms [CPU] 09.00" -id UA1db01 -add
jpctool alarm bind -key Windows -table "PFM Windows Template Alarms [CPU] 09.00" -id TA1ap01
```

確認：

```
PFM01# jpctool alarm list -key UNIX
```

5. JP1/IM3 へ（構成定義と forward）

PFM01・WEB01・DB01（すべて同じ）：

```
firewall-cmd --add-port=20306/tcp --permanent
firewall-cmd --reload
```

JP1IM1：

```
firewall-cmd --add-port=20098/tcp --permanent
firewall-cmd --reload
cat > /etc/opt/jp1base/conf/route/jbs_route.conf <<'EOF'
[jp1im1]
pfm01
web01
db01
ap01
EOF
jbsrt_distrib -f
```

WEB01・DB01（どちらも同じ）：

```
cat > /etc/opt/jp1base/conf/event/servers/default/forward <<'EOF'
to-upper
E.SEVERITY IN Emergency Alert Critical Error Warning
OR
B.ID IN 00000301 00000302
end-to
EOF
jevreload
```

確認：

```
WEB01# jbsrt_get
```

6. stress-ng で CPU を試す（異常 → 正常に戻る）

WEB01：

```
stress-ng --cpu 2 --timeout 25s &
```

（40 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep 00000301
```

7. fallocate でディスクを試す

DB01：

```
fallocate -l 12G /var/tmp/big
```

（8 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep 00000302
```

8. 片付け（ファイルを消すと正常に戻る）

DB01：

```
rm -f /var/tmp/big
```

（8 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep 00000302
```

考え方：エージェントは自分から PFM - Manager（22285/tcp）につながり、性能データを渡します。アラームはアラームテーブルにまとめてエージェントに関連付けると見張り始めます。JP1 イベントはエージェントのサーバー（Action Handler=LOCAL）から出るので、forward もエージェントのサーバーで書きます。


## 解答例 お題 168 JP1/NNMi の応用

1. ノードグループと、JP1 イベント転送の絞り込み

画面：NNMi コンソールの［ノードグループ］で ネットワーク機器（カテゴリ ルーター・スイッチ）と サーバー（カテゴリ サーバー・10.168.10.0/24）を追加、［JP1 イベント転送］で ネットワーク機器 に絞って保存

確認：

```
NNMI1# nnmtopodump.ovpl -type node -u system -p system
```

2. インシデントの設定

画面：［インシデントの設定］で CiscoConfigManEvent の有効を外し、SNMPLinkDown を 重要警戒域 に

3. 確かめる：サーバーの障害は転送しない、設定変更はインシデントにならない

画面：DB01 の電源を切る

（35 秒ほど待つ）

SW-FL1：

```

enable
configure terminal
interface FastEthernet0/24
description spare
end
```

（2 秒ほど待つ）

確認：

```
NNMI1# nnmtopodump.ovpl -type node -u system -p system | grep db01
JP1IM1# jcoevtreport | grep -c db01
NNMI1# nnmtrapdump.ovpl | tail -3
```

4. SW-FL2 の保守（サービス停止中）

画面：DB01 の電源を戻す

NNMI1：

```
nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode OUTOFSERVICE
```

画面：GW-RT のノードの画面で、インタフェース Gi0/2 を管理対象外に

画面：SW-FL2 の電源を切る（保守）

（35 秒ほど待つ）

画面：SW-FL2 の電源を戻す

NNMI1：

```
nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode MANAGED
```

画面：GW-RT の Gi0/2 を管理対象に戻す

確認：

```
JP1IM1# jcoevtreport | grep -c 'SW-FL2\|Gi0/2'
```

5. JP1/IM3：監視ツリーと、対処済みで NNMi も解決済みに

画面：SW-FL1 の電源を切る（障害）

（35 秒ほど待つ）

画面：IM - View の［監視ツリー］で生成（NNMi が監視するノードも出る）

画面：SW-FL1 の電源を戻す

（35 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep 'SW-FL1'
NNMI1# nnmtopodump.ovpl -type node -u system -p system | grep SW-FL1
```

考え方：NNMi の JP1 への転送は「最小の重大度」と「ノードグループ」で絞ります。保守で止める機器は管理モードを OUTOFSERVICE にし、隣の機器のインタフェースも管理対象外にします。終わったら必ず MANAGED に戻します。


## 解答例 お題 169 JP1 の総合演習と冗長化の確認

1. AJS3：WEBGRP と NIGHTLY

AJS01：

```
ajsagtadd -g WEBGRP -l WEB01:16,WEB02:8
mkdir -p /root/ajs
cat > /root/ajs/nightly.txt <<'EOF'
unit=MINATO,,jp1admin,;
{
    ty=g;
    unit=NIGHTLY,,jp1admin,;
    {
        ty=n;
        sd=1,en;
        st=1,02:00;
        cy=1,(1,d);
        ar=(f=DBBKUP,t=REPORT);
        unit=DBBKUP,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/db_backup.sh";
            ex="DB01";
            un="batch";
        }
        unit=REPORT,,jp1admin,;
        {
            ty=j;
            sc="/opt/batch/report.sh";
            ex="WEBGRP";
        }
    }
}
EOF
ajsdefine -F AJSROOT1 /root/ajs/nightly.txt
ajsentry -F AJSROOT1 /MINATO/NIGHTLY
```

確認：

```
AJS01# ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY
```

2. PFM：MINATO UNIX を関連付け、正常に戻った通知も転送

（6 秒ほど待つ）

PFM01：

```
jpctool alarm import -f /root/pfm/minato_unix.txt -y
jpctool alarm bind -key UNIX -table "MINATO UNIX" -id UA1web01
jpctool alarm bind -key UNIX -table "MINATO UNIX" -id UA1web02
jpctool alarm bind -key UNIX -table "MINATO UNIX" -id UA1db01
```

WEB01・WEB02・DB01（すべて同じ）：

```
cat > /etc/opt/jp1base/conf/event/servers/default/forward <<'EOF'
to-upper
E.SEVERITY IN Emergency Alert Critical Error Warning
OR
B.ID IN 00000301
end-to
EOF
jevreload
```

確認：

```
PFM01# jpctool service list -id "UA*"
PFM01# jpctool alarm list -key UNIX -table "MINATO UNIX"
```

3. JP1/IM3 の自動アクション（夜間バッチの異常 → AJS01 で再実行）

AJS01：

```
echo 'jp1admin:jp1im1:root' >> /etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf
jbsmkumap
```

JP1IM1：

```
cat > /etc/opt/jp1cons/conf/action/actdef.conf <<'EOF'
DESC_VERSION=4
act RERUN-NIGHTLY
    cmt 夜間バッチの異常は AJS01 で 1 回だけ再実行
    aid 1
    eid 00004107
    cnd
        E.ROOT_OBJECT_NAME IN /MINATO/NIGHTLY
    end-cnd
    usr jp1admin
    hst ajs01
    cmd /opt/jp1ajs2/bin/ajsrerun -F AJSROOT1 /MINATO/NIGHTLY
    det 600
end-act
EOF
jcamakea
jcachange
```

確認：

```
AJS01# jbsgetumap
```

4. 確かめる：DBBKUP を 1 回失敗させる → 自動で再実行して正常終了

DB01：

```
touch /backup/STOP
chown batch:batch /backup/STOP
```

AJS01：

```
ajsleave -F AJSROOT1 /MINATO/NIGHTLY
ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY
```

（12 秒ほど待つ）

確認：

```
JP1IM1# jcashowa
AJS01# ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY
```

5. 監視ツリー

画面：IM - View の［監視ツリー］で生成

確認：

```
JP1IM1# jbsrt_get
```

6. 冗長化：JP1IM1 が止まっている間のイベントは、再開後に届く

JP1IM1：

```
/etc/opt/jp1base/jbs_stop
```

WEB01：

```
jevsend -i 150 -m 'event while manager is down' -e SEVERITY=Error
```

（4 秒ほど待つ）

JP1IM1：

```
/etc/opt/jp1base/jbs_start
/etc/opt/jp1cons/jco_start
```

（5 秒ほど待つ）

確認：

```
JP1IM1# jcoevtreport | grep 00000150
```

7. 冗長化：WEB01 が止まっても REPORT は WEB02 で

画面：WEB01 の電源を切る

AJS01：

```
ajsentry -F AJSROOT1 -n /MINATO/NIGHTLY
```

（10 秒ほど待つ）

確認：

```
AJS01# ajsshow -F AJSROOT1 -R /MINATO/NIGHTLY
AJS01# ajsagtshow -a WEB01
WEB02# tail -1 /opt/batch/report.log
```

8. 冗長化：PFM01 の停止と再開

画面：WEB01 の電源を戻す

PFM01：

```
jpcspm stop -key all
```

（3 秒ほど待つ）

PFM01：

```
jpcspm start -key all
```

（17 秒ほど待つ）

確認：

```
PFM01# jpctool service list -id "UA*"
```

9. 夜間バッチを計画実行に戻す

AJS01：

```
ajsentry -F AJSROOT1 /MINATO/NIGHTLY
```

確認：

```
AJS01# ajsshow -F AJSROOT1 -s /MINATO/NIGHTLY
```

考え方：冗長化は「止まったときに何が代わりをするか」を決めておくことです。イベントは再送（forward-limit のあいだ）、ジョブは実行エージェントグループ、一時的な失敗は自動アクションの再実行。自動アクションを動かすサーバー（AJS01）には、依頼元 jp1im1 のマッピングが要ります。


## 解答例 お題 170〜178 障害対応（JP1 編）

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 170-1 | WEB02 を入れなおして構成定義がなくなり（jbsrt_get に上位がない）、しかも firewalld の 20306・20238/tcp が閉じている。jbsrt_distrib も web02 だけ失敗する | WEB02 で firewall-cmd --add-port=20306/tcp --add-port=20238/tcp --permanent → --reload → JP1IM1 で jbsrt_distrib（y）→ WEB02 で jbsrt_get |
| 170-2 | AP01 の forward の E.SEVERITY から Warning を消した（Emergency Alert Critical Error だけ） | forward を E.SEVERITY IN Emergency Alert Critical Error Warning に戻す（Set-Content）→ jevreload |
| 170-3 | WEB01 の /etc/hosts から jp1im1 の行を消した。上位の名前が引けず転送に失敗し、イベントは再送待ちでたまっている（統合トレースログ） | echo '10.161.10.10  jp1im1' >> /etc/hosts（数秒で、たまっていたイベントも再送されて届く） |
| 171-1 | applog.conf の ERROR の ACTDEF を "error"（小文字）に書き換えた。正規表現は大文字と小文字を区別するので ERROR の行に合わない | ACTDEF=<Error>00000111 "ERROR" に戻す → jevlogreload -a APPLOG |
| 171-2 | jevlog_start.conf の監視ファイルを /var/log/message（s が抜けた）にした。再起動のとき DBLOG が始まらない（統合トレースログに「監視するファイルがありません」） | /var/log/messages に直す → jevlogstart -a DBLOG -f /etc/opt/jp1base/conf/event/dblog.conf /var/log/messages（または JP1/Base の再起動） |
| 171-3 | JP1_Base_Evtrap のスタートアップの種類を Manual にした。再起動で止まったまま | Set-Service JP1_Base_Evtrap -StartupType Automatic → Start-Service JP1_Base_Evtrap |
| 172-1 | WEB02 の jp1BsUmap.conf を jp1admin:ajs01:root にした（依頼元の jp1im1 の行がない）。RESTART-HTTPD が「ユーザーマッピングが定義されていません」で実行できない | jp1admin:jp1im1:root を足す → jbsmkumap → systemctl start httpd（すぐに試すと det 300 の抑止に当たる） |
| 172-2 | jcochsev.conf に E.SEVERITY IN Critical を足した。条件は変える前のイベント（Error）で判定するので、合わなくなった | その行を消す → jco_spmd_reload |
| 172-3 | MAIL-OPS に det 3600 を入れた。抑止はアクションの定義ごとなので、1 時間のあいだほかの Error 以上のメールも止まる（jcashowa に「抑止」） | det の行を消す → jcamakea → jcachange（数を減らしたいなら繰り返しイベントでまとめる） |
| 173-1 | DB01 のユーザーマッピングを jp1admin:ajs01:root にした（batch がない）。un=batch の DBBKUP が起動失敗 | jp1admin:ajs01:root,batch に戻す → jbsmkumap → ajsrerun -F AJSROOT1 /MINATO/NIGHTLY |
| 173-2 | WEB01 の 20242/tcp が --permanent なしで開けてあり、再起動で閉じた（ajsagtshow の CONNECT が Uc） | firewall-cmd --add-port=20242/tcp --permanent → --reload → ajsrerun |
| 173-3 | Administrator のパスワードを変えたが、JP1/Base に登録したパスワード（jbsmkpass）は古いまま。PC ジョブがログオンできずに起動失敗 | jbsmkpass -u Administrator -p P@ssw0rd2027 → ajsrerun |
| 174-1 | SALES を ajsentry -n（即時実行）で登録しなおした。1 回だけ動いて（ファイルがないので IMPORT は異常）終わり、起動条件を見張っていない | ajsleave → ajsentry -F AJSROOT1 -c /MINATO/SALES → sales.csv をいったんよけて、10 秒以上たってから置きなおす |
| 174-2 | 定義を上書きしたとき RECOVER を ty=j（ふつうのジョブ）にした。IMPORT が異常のときに動かない | ajsleave → ajsprint で出して RECOVER を ty=rj に → ajsdefine -F AJSROOT1 -d /MINATO -f → ajsentry -c → NG のファイルは手で /data/error へ（または置きなおして確かめる） |
| 174-3 | AJS01 の 20243/tcp（終了の通知）を閉じた。DB01 でジョブは終わっても、AJS01 に知らせが届かず実行中のまま | firewall-cmd --add-port=20243/tcp --permanent → --reload（たまっていた知らせが届き、NOTIFY へ進む） |
| 175-1 | カレンダーを定義しなおしたとき cl=2027/1/3 を cl=2027/1/4 と書いた。1/4 が休業日になり、第 1 運用日が 1/5 | DAILY・MONTHLY・WEEKLY・REPORT を ajsleave → ajsprint /MINATO で出して cl=2027/1/3 に → ajsdefine -F AJSROOT1 -f → 3 つを ajsentry |
| 175-2 | WEB02 の同時実行数を 0（00:00-00:00=0）にしたまま。グループの中で WEB02 にはジョブが配られず、WEB01（同時実行数 1）で 1 つずつ動く | ajsagtalt -a WEB02 -c 00:00-00:00=5（メンテナンスは保留 -t h／-t e を使うと戻し忘れに気づきやすい） |
| 175-3 | WEEKLY の shd=3。1/1（金）から前の運用日（12/28（月））までは 4 日なので、ずらせずに実行しない | ajsleave → shd=1,4 にして ajsdefine -d /MINATO -f → ajsentry |
| 176-1 | DB01 の接続先を pfm1（存在しない名前）にした。エージェントが PFM01 に登録されない | jpcspm stop -key all → jpcconf mgrhost define -host pfm01 -y → jpcspm start -key all |
| 176-2 | MINATO UNIX の Disk Free を inactive にしたまま | jpctool alarm active -key UNIX -table "MINATO UNIX" -alarm "Disk Free" |
| 176-3 | WEB01 の forward を標準（Warning 以上と 00000201）にした。回復の 00000301 Information が送られない（PFM の JP1 イベントは WEB01 から出る） | B.ID IN 00000201 00000301 00000302 に足す → jevreload |
| 177-1 | 保守のあと SW-FL2 を OUTOFSERVICE のままにした（状態は無効、ポーリングしない） | nnmmanagementmode.ovpl -u system -p system -node.name SW-FL2 -mode MANAGED |
| 177-2 | ノードグループ「ネットワーク機器」の条件をルーターだけにした。SW-FL1 がグループから外れ、JP1 に転送されない | ［ノードグループ］で条件のカテゴリにスイッチを戻す |
| 177-3 | ［インシデントの設定］で NodeDown・InterfaceDown を警戒域にした。JP1 には Warning で届く | ［インシデントの設定］で NodeDown・InterfaceDown の重大度を既定に戻す |
| 178-1 | WEB01 の conf の forward-limit を 10 秒にした。マネージャーが止まっている間のイベントを 10 秒で捨てる（統合トレースログに「破棄しました」） | forward-limit 86400 に戻す → jevreload（またはイベントサービスの再起動） |
| 178-2 | NIGHTLY を上書きしたとき REPORT を ex="WEB01" にした。WEB01 が止まると WEB02 に回らない | ajsleave → ex="WEBGRP" にして ajsdefine -d /MINATO -f → ajsentry |
| 178-3 | AJS01 のマッピングから jp1admin:jp1im1:root を消した。RERUN-NIGHTLY が「ユーザーマッピングが定義されていません」で実行できない | jp1admin:jp1im1:root を足す → jbsmkumap → 残っている NIGHTLY は ajsrerun で手で動かす |
