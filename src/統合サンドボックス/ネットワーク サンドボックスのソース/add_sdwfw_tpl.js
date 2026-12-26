/* =====================================================================
   V36 テンプレート — お題 229（Catalyst SD-WAN をあげる：Manager → Validator → Controller → WAN Edge）と障害対応 230-1〜5
     テンプレート「Cisco SD-WAN（Manager・Validator・Controller・エッジ 3 台）」の完成形（20.12.3・17.12.03a）を 20.15.1・17.15.01a に
     新しい番号で作ったテンプレートなので、_renum:1・_renum2:1
   ===================================================================== */
var SFWT_DL="C:\\Users\\admin\\Downloads\\";
function sfwtPc(o){ o=o||{}; const L=["vmanage-20.15.1-x86_64.tar.gz","viptela-20.15.1-x86_64.tar.gz","c8000be-universalk9.17.15.01a.SPA.bin"]; if(o.v) L.push("c8000v-universalk9.17.15.01a.SPA.bin");
  return L.map(function(f,i){ return {path:SFWT_DL+f,name:f,size:SFW_IMG[f].size,mt:"2026-12-21 1"+i+":0"+i}; }); }
function sfwtBase(B,o){ o=o||{}; sdwLabBuild(B,true); const N=B.net, P=N.dev("mgr").sdw.mgr, R=sfwRepoOf(P); R.pc=sfwtPc(o);
  N.data.devs.forEach(function(d){ if(d.sdw) sfwOf(d); }); N.recompute(); N.recompute(); }
/* 版をそのまま変えた形にする（テンプレート用）：ids の機器を ver に（Default も） */
function sfwtSet(N,ids,ver,o){ o=o||{}; ids.forEach(function(id){ const dv=N.dev(id), S=sfwOf(dv); const old=S.act;
  if(!S.inst.some(function(x){ return x.v===ver; })) S.inst.push({v:ver,t:Date.now()-86400000*(o.days||1)}); S.act=ver; S.def=o.def===false?old:ver; S.prev=old!==ver?old:S.prev; S.conf="auto"; }); }
function sfwtRepo(N,files){ const P=N.dev("mgr").sdw.mgr, R=sfwRepoOf(P), t=Date.now()-86400000*2; files.forEach(function(f){ R.repo.push({file:f,st:"Uploaded",t0:t,t1:t+60000,size:SFW_IMG[f].size}); }); }
var SFWT_STEPS=["MANAGER：Maintenance › Software Upgrade（WAN Edge・Controller・Manager）と Tasks","各機器：show version・show software（エッジは show sdwan software）","エッジ：show sdwan control connections","BR1-PC：ping 192.168.10.10（HUB-SRV）"];
var SFWT_TPL=[
{id:"odai3005",_renum:1,_renum2:1,name:"お題 229 Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge）",tag:"お題",
 desc:"動いている SD-WAN（Manager・Validator・Controller が 20.12.3、HUB-ED・BR1-ED・BR2-ED が 17.12.03a）を、20.15.1・17.15.01a にあげます。Manager の GUI は admin / Sandbox#1。"+
  "①事前確認：エッジの show sdwan control connections、BR1-PC から ping 192.168.10.10、MANAGER のコンソールで request nms configuration-db backup path /home/admin/db_backup ②Maintenance › Software Repository の Add New Software › Manager で、作業用のパソコンの 3 つのファイル（vmanage-20.15.1…・viptela-20.15.1…・c8000be-universalk9.17.15.01a…）を入れる"+
  " ③Software Upgrade の Manager タブ：MANAGER を Upgrade（20.15.1）→ Activate（GUI が切れる。戻ったらサインインし直す）→ Set Default Version ④Controller タブ：VALIDATOR、次に CONTROLLER を、Upgrade（Activate and Reboot）→ Set Default Version。CONTROLLER の再起動中も BR1-PC から HUB-SRV に届くことを確かめる"+
  " ⑤WAN Edge タブ：BR2-ED（1 台で様子を見る）→ BR1-ED → HUB-ED の順に 1 台ずつ、Upgrade（Activate and Reboot）→ Set Default Version ⑥全部の show version が 20.15.1・17.15.01a、Default も新しい版、制御接続と ping が戻っていれば完成です。",
 build:function(B){ sfwtBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 229 Catalyst SD-WAN のソフトウェア更新","","Manager の GUI：admin / Sandbox#1","① 事前確認とバックアップ（configuration-db）","② Maintenance › Software Repository：","   Add New Software › Manager（3 つ）","③ Software Upgrade › Manager：Upgrade → Activate","   → Set Default Version","④ Controller：VALIDATOR → CONTROLLER","⑤ WAN Edge：BR2-ED → BR1-ED → HUB-ED（1 台ずつ）","",'確かめ方：'].concat(SFWT_STEPS))}];
var SFWT_TS=[
["1","BR1-ED の Upgrade で 17.15.01a が選べない","作業の担当から：「コントローラー 3 台は 20.15.1 にした。WAN Edge のファイルも Software Repository に入れたのに、BR1-ED を選んで Upgrade を押すと、Version に 17.15.01a が出てこない」。",
 function(B){ sfwtBase(B,{v:true}); const N=B.net; sfwtSet(N,["mgr","val","ctl"],"20.15.1"); sfwtRepo(N,["vmanage-20.15.1-x86_64.tar.gz","viptela-20.15.1-x86_64.tar.gz","c8000v-universalk9.17.15.01a.SPA.bin"]); },["MANAGER：Maintenance › Software Repository（Platform の列）","BR1-ED：show version（機種）","作業用のパソコンのファイル（Add New Software）"]],
["2","VALIDATOR が停電のあと 20.12.3 に戻った","監視の担当から：「先週、3 台のコントローラーを 20.15.1 にした。昨夜、データセンターで短い停電があった。けさ見ると VALIDATOR だけ 20.12.3 で動いている。MANAGER と CONTROLLER は 20.15.1 のまま」。",
 function(B){ sfwtBase(B,{}); const N=B.net; sfwtSet(N,["mgr","ctl"],"20.15.1",{days:7}); sfwtSet(N,["val"],"20.15.1",{days:7,def:false}); const S=sfwOf(N.dev("val")); S.prev=S.act; S.act="20.12.3"; S.why="再起動したので Default の版（20.12.3）で起動しました"; sfwtRepo(N,["vmanage-20.15.1-x86_64.tar.gz","viptela-20.15.1-x86_64.tar.gz","c8000be-universalk9.17.15.01a.SPA.bin"]); },["MANAGER：Software Upgrade › Controller（Current Version と Default Version）","VALIDATOR：show software"]],
["3","WAN Edge の Upgrade が ✖ で止まる","作業の担当から：「MANAGER は 20.15.1 にした（Default も）。時間がないので、支店の WAN Edge から先にあげようとしたら、BR2-ED の Upgrade でエラーが出て進めない」。",
 function(B){ sfwtBase(B,{}); const N=B.net; sfwtSet(N,["mgr"],"20.15.1"); sfwtRepo(N,["vmanage-20.15.1-x86_64.tar.gz","viptela-20.15.1-x86_64.tar.gz","c8000be-universalk9.17.15.01a.SPA.bin"]); },["MANAGER：Software Upgrade › WAN Edge の Upgrade（エラーの中身）","MANAGER：Software Upgrade › Controller（Current Version）"]],
["4","VALIDATOR の Upgrade が Failure になる","作業の担当から：「MANAGER は 20.15.1 にした。VALIDATOR を Upgrade したら、Tasks に Failure と出る。何度やっても同じ。CONTROLLER はまだ」。メモ：「VALIDATOR は 2 年前に 20.9.4 から 20.12.3 にあげたきり」。",
 function(B){ sfwtBase(B,{}); const N=B.net; sfwtSet(N,["mgr"],"20.15.1"); sfwtRepo(N,["vmanage-20.15.1-x86_64.tar.gz","viptela-20.15.1-x86_64.tar.gz","c8000be-universalk9.17.15.01a.SPA.bin"]);
   const S=sfwOf(N.dev("val")); S.inst.unshift({v:"20.9.4",t:Date.UTC(2024,10,12,1,0,0)}); S.inst.forEach(function(x){ if(x.v==="20.12.3") x.t=Date.UTC(2024,11,3,1,0,0); }); S.prev="20.9.4";
   const P=N.dev("mgr").sdw.mgr, R=sfwRepoOf(P), t=Date.now()-1800000, msg=sfwInstall(N,N.dev("val"),"20.15.1").msg;
   R.tasks.unshift({id:++R.seq,name:"Software Install",ver:"20.15.1",act:false,t0:t,t1:t+6000,st:"Failure",devs:[{d:"val",host:"VALIDATOR",st:"Failure",msg:msg,ph:"install",log:[sfwTime(t)+" Software Install を始めました（20.15.1）",sfwTime(t+6000)+" "+msg]}]}); },
 ["MANAGER：Software Upgrade の Tasks（Failure の Message・Log）","VALIDATOR：show software"]],
["5","BR2-ED が新しい版から元に戻った","作業の担当から：「コントローラー 3 台は 20.15.1 にした。昨夜 BR2-ED を Upgrade（Activate and Reboot）した。そのすぐあと、MANAGER の VM のメンテナンス（再起動）が予定どおり始まった。けさ見ると BR2-ED は 17.12.03a で動いていて、Tasks は Failure」。",
 function(B){ sfwtBase(B,{}); const N=B.net; sfwtSet(N,["mgr","val","ctl"],"20.15.1",{days:3}); sfwtRepo(N,["vmanage-20.15.1-x86_64.tar.gz","viptela-20.15.1-x86_64.tar.gz","c8000be-universalk9.17.15.01a.SPA.bin"]);
   const dv=N.dev("br2"), S=sfwOf(dv), t=Date.now()-9*3600000; S.inst.push({v:"17.15.01a",t:t+60000}); S.act="17.12.03a"; S.def="17.12.03a"; S.prev="17.15.01a"; S.conf="auto"; S.why="upgrade-confirm の時間のうちに Manager とつながらなかったので、前の版（17.12.03a）に戻りました";
   const P=N.dev("mgr").sdw.mgr, R=sfwRepoOf(P);
   R.tasks.unshift({id:++R.seq,name:"Software Install（Activate and Reboot）",ver:"17.15.01a",act:true,t0:t,t1:t+1500000,st:"Failure",devs:[{d:"br2",host:"BR2-ED",st:"Failure",msg:S.why,ph:"boot",
     log:[sfwTime(t)+" Software Install を始めました（17.15.01a）",sfwTime(t+60000)+" c8000be-universalk9.17.15.01a.SPA.bin を Manager から受け取りました","Signature verification Suceeded.",sfwTime(t+60000)+" Installed 17.15.01a（再起動はまだ）",sfwTime(t+61000)+" Activate 17.15.01a：再起動します",
       sfwTime(t+300000)+" 17.15.01a で起動しました。Manager とつながるのを待っています（upgrade-confirm 12 分）",sfwTime(t+1020000)+" （シミュレーター）upgrade-confirm timer expired. Reverting to 17.12.03a",sfwTime(t+1500000)+" "+S.why]}]});
   sdwAudit(P,"Manager の VM のメンテナンスで再起動しました"); },["MANAGER：Software Upgrade › WAN Edge・Tasks（BR2-ED の Log）","BR2-ED：show sdwan software","MANAGER：Administration › Audit Log"]]];
SFWT_TS.forEach(function(x){ const no="230-"+x[0];
  SFWT_TPL.push({id:"ts3006_"+x[0],_renum:1,_renum2:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 229（Catalyst SD-WAN をあげる）の途中の形に、この申告の障害を入れてあります。Manager の GUI は admin / Sandbox#1］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]).concat(["","確かめ方："].concat(SFWT_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,SFWT_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,SFWT_TPL);
/* Manager のバックアップ（Cisco の資料のコマンド） */
vdef("manager","P","request nms configuration-db backup path <word~Path>",function(s,a){ return ["Starting backup of configuration-db","config-db backup logs are available in /var/log/nms/neo4j-backup.log file","Successfully saved database to "+a[0]+".tar.gz"]; });
