/* JP1 編：お題 161〜169（配置のみ）の共通部品とテンプレート */
/* jpLab(B, no, list): GW-RT と SW-SRV、JP1IM1（JP1/IM3 - Manager）と、list のサーバー（[id, ラベル, IP の末尾, "lx"|"win", 製品, x, y]）
   サーバーのセグメントは 10.<no>.10.0/24、ホスト名は小文字の短い名前、名前は hosts で引く */
function jpLab(B,no,list,o){ o=o||{}; const N=B.net, net="10."+no+".10.", gw=net+"1";
  B.dev("router","rt","GW-RT",o.rx||520,40); B.dev("switch","sw","SW-SRV",o.sx||520,190);
  B.conf("rt","hostname GW-RT\nno ip domain-lookup\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address "+gw+" 255.255.255.0\n no shutdown\nntp master 3");
  B.link("rt","GigabitEthernet0/0","sw","GigabitEthernet0/1");
  const all=[];
  if(!o.noIm){ B.jp1("im","im","JP1IM1",o.imx||160,o.imy||360,net+"10","255.255.255.0",gw); all.push(["im","JP1IM1",10,"lx"]); }
  list.forEach(function(x){ const id=x[0], lab=x[1], ip=net+x[2];
    if(x[3]==="win"){ B.win(id,lab,x[5],x[6],ip,"255.255.255.0",gw,"srv"); B.winSet(id,{host:lab,tz:"Tokyo Standard Time"}); }
    else { B.linux(id,lab,x[5],x[6],ip,"255.255.255.0",gw); B.lxSet(id,{host:lab.toLowerCase()}); }
    if(x[4]) N.jp1Install(id,x[4]); all.push(x); });
  let port=1; all.forEach(function(x){ B.link("sw","FastEthernet0/"+(port++),x[0],"Ethernet0"); });
  const hostsLines=all.map(function(x){ return padR(net+x[2],14)+x[1].toLowerCase(); });
  all.forEach(function(x){ const dv=N.dev(x[0]);
    if(x[3]==="win") jp1FWrite(N,dv,WIN_HOSTS,"# Copyright (c) 1993-2009 Microsoft Corp.\r\n#\r\n# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.\r\n#\r\n"+hostsLines.join("\r\n")+"\r\n");
    else lxWrite(N,dv,"/etc/hosts","127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n"+hostsLines.join("\n")+"\n"); });
  N.recompute(); return {net:net}; }
/* 前のお題までの状態を作る部品 */
function jpFw(B,id,ports){ B.lx(id,["firewall-cmd --add-port="+ports.map(function(p){ return p+"/tcp"; }).join(" --add-port=")+" --permanent","firewall-cmd --reload"]); }
function jpRoute(B,mgr,hosts){ const N=B.net, dv=N.dev(mgr); jbsWrite(N,dv,"route/jbs_route.conf","["+jbsName(dv)+"]\n"+hosts.join("\n")+"\n"); N.recompute(); N.jbsDistrib(mgr,jbsRouteParse(jbsRead(N,dv,"route/jbs_route.conf"),jbsName(dv))); }
function jpUmap(B,id,lines){ const N=B.net, dv=N.dev(id), nl=dv.win?"\r\n":"\n", t=(jbsRead(N,dv,"user_acl/jp1BsUmap.conf")||"").replace(/\r?\n?$/,nl)+lines.join(nl)+nl; jbsWrite(N,dv,"user_acl/jp1BsUmap.conf",t); jbsOf(dv).umap=jbsUmapParse(t).ents; if(dv.win) lines.forEach(function(l){ jbsOf(dv).pw[l.split(":")[2].split(",")[0].toLowerCase()]=true; }); }
function jpFwd(B,id,text){ const N=B.net, dv=N.dev(id); jbsWrite(N,dv,"event/servers/default/forward",text); jbsOf(dv).fwd=jbsFwdParse(text); }
function jpAgt(B,mgr,name,host,lim){ const A=ajsOf(B.net.dev(mgr)); A.agents[name]={host:host,cexe:[["00:00","00:00",lim==null?5:lim]],st:"Ef",desc:""}; }
function jpUnits(B,mgr,text,dst){ const A=ajsOf(B.net.dev(mgr)), P=ajsParse(text); if(P.err) throw new Error("jpUnits: "+P.err); const par=ajsFind(A,dst||"/"); P.units.forEach(function(u){ par.kids.push(u); }); }
var JP_FWD_161="# JP1/Base - Event Server Forwarding Setting File\nto-upper\nE.SEVERITY IN Emergency Alert Critical Error Warning\nOR\nB.ID IN 00000201\nend-to\n";
var ODAI_TPL_JP1=[
{id:"odai161",name:"お題 161 JP1/Base と JP1/IM3 の基本（配置のみ）",tag:"お題",desc:"お題集のお題 161 の構成です。JP1IM1（JP1/IM3 - Manager と JP1/Base、導入直後）と、JP1/Base を入れたばかりのサーバー WEB01・WEB02（Rocky Linux 9）・AP01（Windows Server 2022）。構成定義を配ってエージェントのイベントを JP1/IM3 に集めます。",
  build:function(B){ jpLab(B,161,[["web1","WEB01",21,"lx",{base:true},340,360],["web2","WEB02",22,"lx",{base:true},520,360],["ap1","AP01",31,"win",{base:true},700,360]]); },
  notes:odaiNote(-300,40,["お題 161 JP1/Base と JP1/IM3 の基本","","① JP1IM1：20098/tcp を開ける、WEB01・WEB02：20306・20238/tcp","② 構成定義 jbs_route.conf（[jp1im1] の下に 3 台）→ jbsrt_distrib","③ 各エージェントの forward：Warning 以上と、ID 00000201（業務の","   開始・終了）を to-upper へ → jevreload","④ jevsend で確かめる（届くもの・届かないもの）","⑤ IM - View（jp1admin / jp1admin）でイベントと対処状況、jcochstat"])}
,
{id:"odai164",name:"お題 164 JP1/AJS3 の基本（配置のみ）",tag:"お題",desc:"お題集のお題 164 の構成です。JP1IM1（JP1/IM3）、AJS01（JP1/AJS3 - Manager）、実行先の DB01・WEB01（Rocky Linux 9、JP1/AJS3 - Agent）と AP01（Windows Server 2022、JP1/AJS3 - Agent）。夜間バッチのジョブネットを定義して、毎日 2:00 に動かします。",
  build:function(B){ const N=B.net; jpLab(B,164,[["ajs","AJS01",11,"lx",{base:true,ajsm:true},340,360],["db1","DB01",21,"lx",{base:true,ajsa:true},520,360],["web1","WEB01",22,"lx",{base:true,ajsa:true},700,360],["ap1","AP01",31,"win",{base:true,ajsa:true},880,360]],{sx:520});
    B.lx("db1",["useradd -m batch","mkdir -p /opt/batch /backup","cat > /opt/batch/db_backup.sh <<'EOF'","#!/bin/sh","# DB のバックアップ（このラボではファイルを書くだけ）","echo \"$(date '+%F %T') backup start\"","tar czf /backup/db_$(date +%Y%m%d).tar.gz /etc/hosts 2>/dev/null","echo \"$(date '+%F %T') backup done\"","exit 0","EOF","chown -R batch:batch /opt/batch /backup","chmod 755 /opt/batch/db_backup.sh"]);
    B.lx("web1",["mkdir -p /opt/batch /var/log/app/archive","cat > /opt/batch/log_archive.sh <<'EOF'","#!/bin/sh","# アプリのログをまとめる","echo \"archive $(ls /var/log/app | wc -l) files\"","exit 0","EOF","chmod 755 /opt/batch/log_archive.sh"]);
    jp1FWrite(N,N.dev("ap1"),"C:\\Jobs\\export.bat","@echo off\r\nrem 売上データの出力\r\necho export start\r\nNew-Item -ItemType Directory -Force C:\\Export\r\nSet-Content -Path C:\\Export\\sales.csv -Value date,amount\r\necho export done\r\nexit /b 0\r\n");
    N.recompute(); },
  notes:odaiNote(-300,40,["お題 164 JP1/AJS3 の基本","","① 実行先（DB01・WEB01・AP01）：ユーザーマッピング","   jp1admin:ajs01:root（DB01 は batch も）、20242/tcp","   AJS01：20241・20243/tcp、実行エージェント DB01・WEB01・AP01","② ユニット定義ファイル：ジョブグループ /MINATO、ジョブネット","   NIGHTLY（DBBKUP → LOGARC、DBBKUP → EXPORT）","③ ajsdefine → ajsprint、ajsentry -n で即時実行 → ajsshow","④ 毎日 2:00 の計画実行（ajsentry）→ ajsshow -s","⑤ AJS01 の JP1 イベントを JP1IM1 へ（構成定義）"])}
,
{id:"odai167",name:"お題 167 JP1/PFM の性能監視（配置のみ）",tag:"お題",desc:"お題集のお題 167 の構成です。JP1IM1（JP1/IM3）、PFM01（JP1/PFM - Manager と Web Console）、PFM - Agent for Platform を入れた WEB01・DB01（Rocky Linux 9）と AP01（Windows Server 2022）。エージェントをマネージャーにつなぎ、アラームで CPU とディスクを監視して JP1/IM3 へ通知します。",
  build:function(B){ const N=B.net; jpLab(B,167,[["pfm","PFM01",11,"lx",{base:true,pfmm:true,pfmw:true},340,360],["web1","WEB01",21,"lx",{base:true,pfma:true},520,360],["db1","DB01",22,"lx",{base:true,pfma:true},700,360],["ap1","AP01",31,"win",{base:true,pfma:true},880,360]],{sx:520});
    ["web1","db1"].forEach(function(id){ B.lxPkg(id,["stress-ng"]); pfmAgt(N.dev(id)).run=true; }); pfmAgt(N.dev("ap1")).run=true;
    B.lx("pfm",["mkdir -p /root/pfm","cat > /root/pfm/README.txt <<'EOF'","監視テンプレート：PFM UNIX Template Alarms [CPU] 09.00 / [DSK] 09.00、PFM Windows Template Alarms [CPU] 09.00","自分のアラームは jpctool alarm export でテンプレートを書き出して直し、jpctool alarm import で取り込む","EOF"]);
    N.recompute(); },
  notes:odaiNote(-300,40,["お題 167 JP1/PFM の性能監視","","① PFM01：22285/tcp を開ける","② エージェント（WEB01・DB01・AP01）：jpcspm stop → jpcconf mgrhost","   define -host pfm01 → jpcspm start、jpctool service list で Active","③ アラームテーブル MINATO UNIX を定義ファイルで取り込む：","   CPU High（CPU % 90 異常・70 警告、2/3、JP1 イベント 00000301）","   Disk Free（/boot 以外の空き 5120 MB 異常・10240 MB 警告、00000302）","④ 関連付け：MINATO UNIX を WEB01・DB01、監視テンプレートの","   UNIX [CPU] を DB01 に追加、Windows [CPU] を AP01","⑤ JP1/IM3 へ：構成定義、forward に 00000301・00000302（正常に戻った通知も）","⑥ stress-ng で CPU、fallocate でディスクを試す"])}
,
{id:"odai162",name:"お題 162 ログの監視（ログファイルトラップとイベントログトラップ）（配置のみ）",tag:"お題",desc:"お題集のお題 162 の構成です。お題 161 の仕上がり（構成定義を配布済み、エージェントのイベントが JP1IM1 に届く）に、アプリのログを書く WEB01、syslog を使う DB01、イベントログを書く AP01 があります。ログの中のエラーを JP1 イベントにして JP1/IM3 で見られるようにします。",
  build:function(B){ const N=B.net; jpLab(B,162,[["web1","WEB01",21,"lx",{base:true},340,360],["db1","DB01",22,"lx",{base:true},520,360],["ap1","AP01",31,"win",{base:true},700,360]]);
    jpFw(B,"im",[20098]); jpFw(B,"web1",[20306,20238]); jpFw(B,"db1",[20306,20238]); jpRoute(B,"im",["web01","db01","ap01"]);
    ["web1","db1"].forEach(function(id){ jpFwd(B,id,JP_FWD_161); }); jpFwd(B,"ap1",JP_FWD_161.replace(/\n/g,"\r\n"));
    B.lx("web1",["mkdir -p /opt/minato/logs","cat > /opt/minato/logs/app.log <<'EOF'","2026-11-28 23:50:01 INFO  order batch finished (128 orders)","2026-11-28 23:59:59 DEBUG cache size=512","EOF"]);
    N.recompute(); },
  notes:odaiNote(-300,40,["お題 162 ログの監視","","① WEB01：/opt/minato/logs/app.log を監視（動作定義 applog.conf：","   ERROR → Error 00000111、WARN → Warning 00000112、DEBUG の行は除外）","   監視名 APPLOG で jevlogstart、jevlogstat","② 再起動しても続くように jevlog_start.conf（START_OPT）","③ DB01：/var/log/messages の minato-db の ERROR → Error 00000121","   （logger -t minato-db で試す）","④ AP01：ntevent.conf でアプリケーションログの MinatoApp の","   エラー → 00000131、JP1/Base EventlogTrap を自動起動にして開始","⑤ JP1/IM3 で 4 種類のイベントを確かめる"])},
{id:"odai163",name:"お題 163 JP1/IM3 の統合監視（自動アクション・重大度変更・繰り返しイベント・監視ツリー）（配置のみ）",tag:"お題",desc:"お題集のお題 163 の構成です。お題 161・162 の仕上がり（構成定義・ログの監視）に、Web サーバー WEB01・WEB02（httpd）と AP01 があります。JP1IM1 には運用担当 ops のメールボックス（Postfix）があります。自動アクションで復旧と通知をし、重大度変更・繰り返しイベントの抑止・監視ツリーで見やすくします。",
  build:function(B){ const N=B.net; jpLab(B,163,[["web1","WEB01",21,"lx",{base:true},340,360],["web2","WEB02",22,"lx",{base:true},520,360],["ap1","AP01",31,"win",{base:true},700,360]]);
    jpFw(B,"im",[20098]); ["web1","web2"].forEach(function(id){ jpFw(B,id,[20306,20238]); B.lxPkg(id,["httpd"]); B.lx(id,["echo '<h1>"+id.toUpperCase()+"</h1>' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); jpFwd(B,id,JP_FWD_161); });
    jpRoute(B,"im",["web01","web02","ap01"]); jpFwd(B,"ap1",JP_FWD_161.replace(/\n/g,"\r\n"));
    const ap=N.dev("ap1"); jbsWrite(N,ap,"event/ntevent.conf","retry-times 3\r\nretry-interval 3\r\nfilter \"Application\" id=00000131\r\ntype Error\r\nsource 'MinatoApp'\r\nend-filter\r\n"); const W=winOf(ap); (W.svc.JP1_Base_Evtrap=W.svc.JP1_Base_Evtrap||{}).start="Automatic"; W.svc.JP1_Base_Evtrap.run=true; jbsEltLoad(N,ap);
    B.lx("web1",["mkdir -p /opt/minato/logs","touch /opt/minato/logs/app.log","cat > /etc/opt/jp1base/conf/event/applog.conf <<'EOF'","FILETYPE=SEQ","MARKSTR=\"DEBUG\"","ACTDEF=<Error>00000111 \"ERROR\"","ACTDEF=<Warning>00000112 \"WARN\"","EOF","echo 'START_OPT=APPLOG:-f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log' >> /etc/opt/jp1base/conf/event/jevlog_start.conf","jevlogstart -a APPLOG -f /etc/opt/jp1base/conf/event/applog.conf /opt/minato/logs/app.log"]);
    B.lxPkg("im",["postfix","s-nail"]); B.lx("im",["useradd -m ops","systemctl enable --now postfix"]);
    N.recompute(); },
  notes:odaiNote(-300,40,["お題 163 JP1/IM3 の統合監視","","① WEB01・WEB02：ユーザーマッピング jp1admin:jp1im1:root","② 自動アクション RESTART-HTTPD：ID 00000141（httpd の停止）なら","   登録ホストで systemctl restart httpd（usr jp1admin・hst $EVHOST・","   det 300）。JP1IM1 のマッピングも","③ 自動アクション MAIL-OPS：Error 以上を ops にメール","④ 重大度変更：AP01 の 00000131 で OrderExport を含むものは Critical","   （jcoimdef -chsev ON → 再起動 → jcochsev.conf → jco_spmd_reload）","⑤ 繰り返しイベント：WEB01 の 00000112（WARN）をまとめる","⑥ 監視ツリーを生成、対処済みにすると色が戻る（jcochstat も）"])},
{id:"odai165",name:"お題 165 JP1/AJS3 の起動条件・リカバリー・再実行（配置のみ）",tag:"お題",desc:"お題集のお題 165 の構成です。お題 164 の仕上がり（実行エージェント DB01・WEB01、ユーザーマッピング、JP1/IM3 への転送）に、売上ファイルを取り込むスクリプトがあります。ファイルが置かれたら動くジョブネットを作り、失敗したときの後始末（リカバリー）と再実行を確かめます。",
  build:function(B){ const N=B.net; jpLab(B,165,[["ajs","AJS01",11,"lx",{base:true,ajsm:true},340,360],["db1","DB01",21,"lx",{base:true,ajsa:true},520,360],["web1","WEB01",22,"lx",{base:true,ajsa:true},700,360]],{sx:520});
    jpFw(B,"im",[20098]); jpFw(B,"ajs",[20241,20243,20306,20238]); jpFw(B,"db1",[20242,20306]); jpFw(B,"web1",[20242,20306]); jpRoute(B,"im",["ajs01","db01","web01"]);
    jpUmap(B,"ajs",["jp1admin:*:root"]); jpUmap(B,"db1",["jp1admin:ajs01:root,batch"]); jpUmap(B,"web1",["jp1admin:ajs01:root"]); jpAgt(B,"ajs","DB01","db01"); jpAgt(B,"ajs","WEB01","web01");
    B.lx("db1",["useradd -m batch","mkdir -p /data/in /data/done /data/error /opt/batch",
      "cat > /opt/batch/import.sh <<'EOF'","#!/bin/sh","# 売上ファイルの取り込み（NG の行があると失敗する）","f=/data/in/sales.csv","[ -f $f ] || { echo \"no file: $f\"; exit 2; }","if grep -q NG $f; then echo \"invalid data in $f\"; exit 1; fi","echo \"imported $(wc -l < $f) lines\"","mv $f /data/done/sales_$(date +%H%M%S).csv","exit 0","EOF",
      "cat > /opt/batch/recover.sh <<'EOF'","#!/bin/sh","# 失敗したファイルを /data/error へよける","mv /data/in/sales.csv /data/error/sales_$(date +%H%M%S).csv 2>/dev/null","echo \"moved to /data/error\"","exit 0","EOF",
      "cat > /opt/batch/long.sh <<'EOF'","#!/bin/sh","# 時間のかかる集計（強制終了を試す）","sleep 300","exit 0","EOF","chmod 755 /opt/batch/*.sh","chown -R batch:batch /data /opt/batch"]);
    B.lx("web1",["mkdir -p /opt/batch","cat > /opt/batch/notify.sh <<'EOF'","#!/bin/sh","echo \"sales import finished\"","exit 0","EOF","chmod 755 /opt/batch/notify.sh"]);
    N.recompute(); },
  notes:odaiNote(-300,40,["お題 165 起動条件・リカバリー・再実行","","① ジョブネット /MINATO/SALES：起動条件 .CONDITION（DB01 の","   /data/in/sales.csv の作成を 10 秒ごとに監視）","   IMPORT（DB01・batch）→ NOTIFY（WEB01）、IMPORT が失敗したら","   リカバリージョブ RECOVER（rj、DB01）","② 起動条件付きで登録（ajsentry -c）、ファイルを置いて動きを見る","③ NG の入ったファイル → IMPORT が異常 → RECOVER が動く、","   JP1/IM3 に 00004107","④ 直してから再実行（ajsrerun）","⑤ 時間のかかるジョブを強制終了（ajskill）"])},
{id:"odai166",name:"お題 166 JP1/AJS3 のカレンダーと実行エージェントグループ（配置のみ）",tag:"お題",desc:"お題集のお題 166 の構成です。JP1/AJS3 - Manager の AJS01 と、同じ処理ができる Web サーバー WEB01・WEB02（JP1/AJS3 - Agent）。会社の休業日（土日・年末年始）を守るスケジュールと、2 台に振り分ける実行エージェントグループを作ります。",
  build:function(B){ const N=B.net; jpLab(B,166,[["ajs","AJS01",11,"lx",{base:true,ajsm:true},340,360],["web1","WEB01",21,"lx",{base:true,ajsa:true},520,360],["web2","WEB02",22,"lx",{base:true,ajsa:true},700,360]],{sx:520});
    jpFw(B,"im",[20098]); jpFw(B,"ajs",[20241,20243,20306,20238]); ["web1","web2"].forEach(function(id){ jpFw(B,id,[20242,20306]); jpUmap(B,id,["jp1admin:ajs01:root"]);
      B.lx(id,["mkdir -p /opt/batch","cat > /opt/batch/report.sh <<'EOF'","#!/bin/sh","# レポートを作る（30 秒かかる）","echo \"report $1 on $(hostname -s)\"","sleep 30","exit 0","EOF","chmod 755 /opt/batch/report.sh"]); });
    jpRoute(B,"im",["ajs01","web01","web02"]); jpUmap(B,"ajs",["jp1admin:*:root"]); jpAgt(B,"ajs","WEB01","web01"); jpAgt(B,"ajs","WEB02","web02");
    N.recompute(); },
  notes:odaiNote(-300,40,["お題 166 カレンダーと実行エージェントグループ","","① ジョブグループ /MINATO のカレンダー：土日と 2026/12/29〜","   2027/1/3 が休業日、2026/12/26（土）は運用日","② DAILY：毎日 7:00（休業日は実行しない）","   MONTHLY：毎月第 1 運用日 6:00、WEEKLY：毎週金曜 18:00","   （休業日なら前の運用日へ）→ ajsshow -s・マンスリー","③ 実行エージェントグループ WEBGRP（WEB01 優先 16・WEB02 8）、","   WEB01 の同時実行数 1","④ REPORT（3 つのジョブを WEBGRP で）→ 振り分けを見る","⑤ WEB01 を保留（ajsagtalt -t h）にすると WEB02 だけ"])}
,
{id:"odai168",name:"お題 168 JP1/NNMi の応用（ノードグループ・管理モード・インシデントの設定）（配置のみ）",tag:"お題",desc:"お題集のお題 168 の構成です。GW-RT と 3 台のスイッチ（SW-SRV・SW-FL1・SW-FL2）、Web と DB のサーバー（SNMP なし、ping で監視）を JP1/NNMi（NNMI1）が監視していて、インシデントは JP1IM1 に転送しています。ネットワーク機器だけを JP1 に上げる・保守中の機器を止める・うるさいインシデントを減らす、を設定します。",
  build:function(B){ const N=B.net, C="Mn#Ro2026";
    B.dev("router","rt","GW-RT",520,40); B.dev("switch","sws","SW-SRV",300,190); B.dev("switch","sw1","SW-FL1",620,190); B.dev("switch","sw2","SW-FL2",860,190);
    B.jp1("im","im","JP1IM1",120,360,"10.168.10.10","255.255.255.0","10.168.10.1"); B.jp1("nnmi","nnm","NNMI1",280,360,"10.168.10.12","255.255.255.0","10.168.10.1");
    B.linux("web1","WEB01",440,360,"10.168.10.21","255.255.255.0","10.168.10.1"); B.linux("db1","DB01",600,360,"10.168.10.22","255.255.255.0","10.168.10.1");
    B.dev("pc","pc1","PC-FL1",620,360); B.pc("pc1","10.168.20.11","255.255.255.0","10.168.20.1"); B.dev("pc","pc2","PC-FL2",860,360); B.pc("pc2","10.168.30.11","255.255.255.0","10.168.30.1");
    B.link("rt","GigabitEthernet0/0","sws","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/1","sw1","GigabitEthernet0/1"); B.link("rt","GigabitEthernet0/2","sw2","GigabitEthernet0/1");
    ["im","nnm","web1","db1"].forEach(function(id,i){ B.link("sws","FastEthernet0/"+(i+1),id,"Ethernet0"); }); B.link("sw1","FastEthernet0/1","pc1","Ethernet0"); B.link("sw2","FastEthernet0/1","pc2","Ethernet0");
    const mon="snmp-server community "+C+" RO\nsnmp-server host 10.168.10.12 version 2c "+C+"\nsnmp-server enable traps snmp linkdown linkup\nsnmp-server enable traps config\n";
    B.conf("rt","hostname GW-RT\nno ip domain-lookup\ninterface GigabitEthernet0/0\n ip address 10.168.10.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/1\n ip address 10.168.20.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/2\n ip address 10.168.30.1 255.255.255.0\n no shutdown\n"+mon);
    [["sws","SW-SRV","10.168.10.2","10.168.10.1"],["sw1","SW-FL1","10.168.20.2","10.168.20.1"],["sw2","SW-FL2","10.168.30.2","10.168.30.1"]].forEach(function(x){ B.conf(x[0],"hostname "+x[1]+"\nno ip domain-lookup\ninterface Vlan1\n ip address "+x[2]+" 255.255.255.0\n no shutdown\nip default-gateway "+x[3]+"\n"+mon); });
    const hosts=["10.168.10.1   gw-rt","10.168.10.2   sw-srv","10.168.20.2   sw-fl1","10.168.30.2   sw-fl2","10.168.10.10  jp1im1","10.168.10.12  nnmi1","10.168.10.21  web01","10.168.10.22  db01"];
    ["im","nnm","web1","db1"].forEach(function(id){ lxWrite(N,N.dev(id),"/etc/hosts","127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n"+hosts.join("\n")+"\n"); });
    ["web1","db1"].forEach(function(id){ B.lxSet(id,{host:id==="web1"?"web01":"db01"}); });
    jpFw(B,"im",[20098]); B.lx("nnm",["firewall-cmd --add-service=snmptrap --permanent","firewall-cmd --reload"]);
    N.recompute(); const NM=nnmDb(lxOf(N.dev("nnm"))); NM.comms=[C]; NM.fwd={on:true,host:"jp1im1",min:2,sync:true}; N.nnmLoadSeeds("nnm",["10.168.10.1","10.168.10.2","10.168.20.2","10.168.30.2","10.168.10.21","10.168.10.22"]); N.recompute(); },
  notes:odaiNote(-300,40,["お題 168 JP1/NNMi の応用","","① ノードグループ：ネットワーク機器（ルーター・スイッチ）、","   サーバー（10.168.10.0/24 のサーバー）","② JP1 イベント転送をネットワーク機器のグループだけに","③ インシデントの設定：CiscoConfigManEvent を無効、","   SNMPLinkDown を重要警戒域に","④ SW-FL2 の保守：nnmmanagementmode.ovpl で OUTOFSERVICE、","   GW-RT の Gi0/2 も管理対象外 → 電源を切って戻す →","   インシデントなし → 元に戻す","⑤ JP1/IM3：監視ツリーに NNMi のノード、対処済みで","   NNMi のインシデントも解決済みに","NNMi：system / system、JP1/IM - View：jp1admin / jp1admin"])}
,
{id:"odai169",name:"お題 169 JP1 の総合演習と冗長化の確認（配置のみ）",tag:"お題",desc:"お題集のお題 169 の構成です。JP1IM1（JP1/IM3）・AJS01（JP1/AJS3）・PFM01（JP1/PFM）・NNMI1（JP1/NNMi）と、Web サーバー WEB01・WEB02、DB サーバー DB01（JP1/Base・AJS3 - Agent・PFM - Agent）。構成定義・ポート・ユーザーマッピング・PFM のエージェント登録までは済んでいます。4 つの製品をつなぎ、止まっても業務と監視が続くことを確かめます。",
  build:function(B){ const N=B.net, C="Mn#Ro2026"; const ag={base:true,ajsa:true,pfma:true};
    jpLab(B,169,[["ajs","AJS01",11,"lx",{base:true,ajsm:true},280,360],["pfm","PFM01",12,"lx",{base:true,pfmm:true,pfmw:true},420,360],["web1","WEB01",21,"lx",ag,700,360],["web2","WEB02",22,"lx",ag,840,360],["db1","DB01",23,"lx",ag,980,360]],{sx:560,rx:560,imx:140});
    B.jp1("nnmi","nnm","NNMI1",560,360,"10.169.10.13","255.255.255.0","10.169.10.1"); B.link("sw","FastEthernet0/7","nnm","Ethernet0");
    ["im","ajs","pfm","web1","web2","db1"].forEach(function(id){ const dv=N.dev(id); lxWrite(N,dv,"/etc/hosts",lxRead(N,dv,"/etc/hosts")+"10.169.10.13  nnmi1\n"); });
    lxWrite(N,N.dev("nnm"),"/etc/hosts",lxRead(N,N.dev("im"),"/etc/hosts"));
    const mon="snmp-server community "+C+" RO\nsnmp-server host 10.169.10.13 version 2c "+C+"\nsnmp-server enable traps snmp linkdown linkup\n";
    B.conf("rt","hostname GW-RT\nno ip domain-lookup\nclock timezone JST 9 0\ninterface GigabitEthernet0/0\n description SRV segment\n ip address 10.169.10.1 255.255.255.0\n no shutdown\nntp master 3\n"+mon);
    B.conf("sw","hostname SW-SRV\nno ip domain-lookup\ninterface Vlan1\n ip address 10.169.10.2 255.255.255.0\n no shutdown\nip default-gateway 10.169.10.1\n"+mon);
    /* JP1/Base: ports, the configuration, mapping */
    jpFw(B,"im",[20098]); jpFw(B,"ajs",[20241,20243,20306,20238]); jpFw(B,"pfm",[22285,20306]); ["web1","web2","db1"].forEach(function(id){ jpFw(B,id,[20242,20306,20238]); jpUmap(B,id,["jp1admin:ajs01:root"+(id==="db1"?",batch":"")]); });
    jpRoute(B,"im",["ajs01","pfm01","web01","web02","db01"]); jpUmap(B,"ajs",["jp1admin:ajs01:root"]);
    /* JP1/AJS3: the agents and the scripts */
    jpAgt(B,"ajs","WEB01","web01"); jpAgt(B,"ajs","WEB02","web02"); jpAgt(B,"ajs","DB01","db01");
    B.lx("db1",["useradd -m batch","mkdir -p /opt/batch /backup","cat > /opt/batch/db_backup.sh <<'EOF'","#!/bin/sh","echo \"backup $(date '+%F %T')\"","if [ -f /backup/STOP ]; then rm -f /backup/STOP; echo 'backup disk busy (retry later)'; exit 1; fi","exit 0","EOF","chmod 755 /opt/batch/db_backup.sh","chown -R batch:batch /opt/batch /backup"]);
    ["web1","web2"].forEach(function(id){ B.lx(id,["mkdir -p /opt/batch","cat > /opt/batch/report.sh <<'EOF'","#!/bin/sh","echo \"daily report on $(hostname -s)\"","echo \"$(date '+%F %T') daily report on $(hostname -s)\" >> /opt/batch/report.log","sleep 5","exit 0","EOF","chmod 755 /opt/batch/report.sh"]); B.lxPkg(id,["stress-ng"]); });
    /* JP1/PFM: the agents are registered */
    ["web1","web2","db1"].forEach(function(id){ pfmAgt(N.dev(id)).mgr="pfm01"; });
    B.lx("pfm",["mkdir -p /root/pfm","cat > /root/pfm/minato_unix.txt <<'EOF'","Alarm Definition File Version=0002","Alarm Definition File Code=UTF-8","[Alarm Data]","[[General]]","Product=U8.0","Alarm Table Name=MINATO UNIX","Alarm Name=\"CPU High\"","Message Text=\"CPU is at %CVS% utilization\"","Check Value Exist=N","[[Advanced Setting]]","Active Alarm=Y","Regular Alarm=N","Evaluate All Data=N","Notify State=Alarm","Monitoring Regularly=Y","Damping=Y","Damping Count=2/3","[[Alarm Condition Expressions]]","Condition=PI_KERNELMODE_USERMODE_PERCENT>=90,70","[[Actions]]","E-mail=None","Command=None","SNMP=None","JP1 Event=Y","[[Action Definition JP1 Event]]","Event ID=301","Action Handler=LOCAL","Message=%MTS","Switch Alarm Level=Y","EOF"]);
    /* JP1/NNMi: GW-RT and SW-SRV, forwarding to JP1/IM */
    B.lx("nnm",["firewall-cmd --add-service=snmptrap --permanent","firewall-cmd --reload"]);
    N.recompute(); const NM=nnmDb(lxOf(N.dev("nnm"))); NM.comms=[C]; NM.fwd={on:true,host:"jp1im1",min:2,sync:true}; N.nnmLoadSeeds("nnm",["10.169.10.1","10.169.10.2"]); N.recompute(); },
  notes:odaiNote(-320,40,["お題 169 JP1 の総合演習と冗長化","","① AJS3：実行エージェントグループ WEBGRP（WEB01 16・WEB02 8）、","   /MINATO/NIGHTLY（DBBKUP → REPORT（WEBGRP））を毎日 2:00","② PFM：MINATO UNIX を取り込み、WEB01・WEB02・DB01 に関連付け、","   forward に 00000301（正常に戻った通知も）","③ JP1/IM3 の自動アクション：NIGHTLY のジョブが異常終了","   （00004107）したら AJS01 で ajsrerun（AJS01 にマッピング）","④ 監視ツリーで 4 製品をまとめて見る","⑤ 冗長化の確認：JP1IM1 の停止中のイベントの再送、","   WEB01 が止まっても REPORT は WEB02、PFM01 の停止と再開、","   GW-RT・SW-SRV の障害が NNMi から上がる"])}
];
TEMPLATES.push.apply(TEMPLATES,ODAI_TPL_JP1);
