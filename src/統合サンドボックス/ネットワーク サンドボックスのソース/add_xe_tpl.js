/* =====================================================================
   Sandbox V18 — お題 224・225「IOS XE のバージョンアップ」
   224 Catalyst 9300 のスタックを 17.06.04 → 17.12.01 に（INSTALL モード）。BUNDLE モードの 1 台は INSTALL モードに切りかえながら。
       9200L（ACC-SW3）は軽い版のイメージ（cat9k_lite_iosxe）で同じ手順
   225 バージョンアップのトラブル（障害対応 225-1〜225-5）
   みなと商事 本社 3 階：10.224.0.0/16（VLAN 10 ユーザー・99 管理・100 サーバー）
   ===================================================================== */
const XE_EN="Minato#En4ble", XE_ADM="Minato#Adm1n";
const XE_VL="vlan 10\n name USER\nvlan 99\n name MGMT\nvlan 100\n name SERVER\n";
function xeMgmt(host){ return "hostname "+host+"\nclock timezone JST 9 0\nservice timestamps log datetime msec localtime show-timezone\nenable secret "+XE_EN+"\nusername netadmin privilege 15 secret "+XE_ADM+"\nno ip domain lookup\nip domain name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\n"; }
function xeVty(){ return "line vty 0 4\n login local\n transport input ssh\n"; }
function xeAccCfg(host,ip,up,ports){ return xeMgmt(host)+XE_VL+ports.map(function(p){ return "interface "+p[0]+"\n description "+p[1]+"\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"; }).join("")+
  "interface "+up+"\n description CORE-SW\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n"+
  "interface Vlan99\n ip address "+ip+" 255.255.255.0\n no shutdown\nip default-gateway 10.224.99.1\n"+xeVty(); }
function xeCoreCfg(o){ o=o||{}; return xeMgmt("CORE-SW")+"ip routing\n"+XE_VL+
  [["TenGigabitEthernet1/1/1","ACC-SW1"],["TenGigabitEthernet1/1/2","ACC-SW2"],["GigabitEthernet1/0/3","ACC-SW3"]].map(function(p){ return "interface "+p[0]+"\n description "+p[1]+"\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n"; }).join("")+
  "interface GigabitEthernet1/0/8\n description TFTP-SRV\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
  "interface Vlan10\n ip address 10.224.10.1 255.255.255.0\n no shutdown\ninterface Vlan99\n ip address 10.224.99.1 255.255.255.0\n no shutdown\n"+
  "interface Vlan100\n ip address 10.224.100.1 255.255.255.0\n"+(o.acl?" ip access-group SRV-PROTECT out\n":"")+" no shutdown\n"+
  (o.acl?"ip access-list extended SRV-PROTECT\n remark サーバー VLAN へは SSH・HTTPS・ping だけ（監査対応）\n permit tcp 10.224.0.0 0.0.255.255 host 10.224.100.10 eq 22\n permit tcp 10.224.0.0 0.0.255.255 host 10.224.100.10 eq 443\n permit icmp any any\n deny   ip any any\n":"")+xeVty(); }
/* 土台。o.acl：CORE-SW のサーバー VLAN に ACL、o.full：ACC-SW3 のフラッシュがいっぱい、o.abort：ACC-SW1 が自動ロールバックで戻ったあと、
   o.bundle2：ACC-SW2 に BUNDLE のやり方で新しい .bin を足したあと、o.bad：TFTP-SRV と ACC-SW1 のイメージが壊れている（USB メモリに正しいイメージ） */
function xeBase224(B,o){ o=o||{}; const N=B.net;
  B.c9300("core","CORE-SW",560,40,1); B.c9300("acc1","ACC-SW1",240,280,2); B.c9300("acc2","ACC-SW2",580,300,1); B.c9200("acc3","ACC-SW3",900,300);
  B.dev("server","tftp","TFTP-SRV",920,40);
  B.dev("pc","pc1","PC1",120,500); B.dev("pc","pc2","PC2",360,500); B.dev("pc","pc3","PC3",580,520); B.dev("pc","pc4","PC4",900,520);
  B.link("core","TenGigabitEthernet1/1/1","acc1","TenGigabitEthernet1/1/1"); B.link("core","TenGigabitEthernet1/1/2","acc2","TenGigabitEthernet1/1/1"); B.link("core","GigabitEthernet1/0/3","acc3","GigabitEthernet1/1/1");
  B.link("core","GigabitEthernet1/0/8","tftp","Ethernet0");
  B.link("acc1","GigabitEthernet1/0/1","pc1","Ethernet0"); B.link("acc1","GigabitEthernet2/0/1","pc2","Ethernet0"); B.link("acc2","GigabitEthernet1/0/1","pc3","Ethernet0"); B.link("acc3","GigabitEthernet1/0/1","pc4","Ethernet0");
  B.pc("tftp","10.224.100.10","255.255.255.0","10.224.100.1");
  [["pc1",11],["pc2",12],["pc3",13],["pc4",14]].forEach(function(p){ B.pc(p[0],"10.224.10."+p[1],"255.255.255.0","10.224.10.1"); });
  B.conf("core",xeCoreCfg(o));
  B.conf("acc1",xeAccCfg("ACC-SW1","10.224.99.11","TenGigabitEthernet1/1/1",[["GigabitEthernet1/0/1","PC1"],["GigabitEthernet2/0/1","PC2"]]));
  B.conf("acc2",xeAccCfg("ACC-SW2","10.224.99.12","TenGigabitEthernet1/1/1",[["GigabitEthernet1/0/1","PC3"]]));
  B.conf("acc3",xeAccCfg("ACC-SW3","10.224.99.13","GigabitEthernet1/1/1",[["GigabitEthernet1/0/1","PC4"]]));
  /* 版：CORE-SW・ACC-SW1・ACC-SW3 は INSTALL モードの 17.06.04、ACC-SW2 は BUNDLE モードの 17.06.04（前の担当者が .bin で起動するようにした） */
  N.xeSetup("acc2",{mode:"BUNDLE",bootCfg:["boot system flash:cat9k_iosxe.17.06.04.SPA.bin"]});
  N.xeSetup("acc3",o.full?{extra:[{ver:"17.03.03",k:"pkgs",t:XE_T0-86400000*700},{ver:"17.06.04",k:"bin",t:XE_T0-3600000}]}:{});
  if(o.abort) N.xeSetup("acc1",{extra:[{ver:"17.12.01",k:"pkgs",t:Date.now()-11*3600000},{ver:"17.12.01",k:"bin",t:Date.now()-11.5*3600000}],st:{"17.06.04":"C","17.12.01":"I"},rom:"17.12.1r",last:"Image Install Abort"});
  if(o.bundle2) N.xeSetup("acc2",{mode:"BUNDLE",extra:[{ver:"17.12.01",k:"bin",t:Date.now()-26*3600000}],bootCfg:["boot system flash:cat9k_iosxe.17.06.04.SPA.bin","boot system flash:cat9k_iosxe.17.12.01.SPA.bin"],
    boot:["flash:cat9k_iosxe.17.06.04.SPA.bin","flash:cat9k_iosxe.17.12.01.SPA.bin"]});
  if(o.bad) N.xeSetup("acc1",{extra:[{ver:"17.12.01",k:"bin",bad:true,t:Date.now()-3*3600000}]});
  const F={"cat9k_iosxe.17.12.01.SPA.bin":xeMarker("cat9k_iosxe.17.12.01.SPA.bin",!!o.bad),"cat9k_lite_iosxe.17.12.01.SPA.bin":xeMarker("cat9k_lite_iosxe.17.12.01.SPA.bin")};
  N.dev("tftp").cfg.tftpFiles=F;
  if(o.bad){ N.data.usb={files:{"cat9k_iosxe.17.12.01.SPA.bin":{text:xeMarker("cat9k_iosxe.17.12.01.SPA.bin"),t:Date.now()-2*3600000}}}; }
  N.recompute(); }
/* 225-3：深夜の自動ロールバックのログ（タイマーが切れた時刻に）と、そのあとの起動時刻 */
function xeAbortLive(N){ const now=Date.now(), J=9*3600000, rt=N.r("acc1"), dv=N.dev("acc1");
  /* 作業：いちばん近い「前の日の 22 時（日本時間）」に activate、2 時間後にタイマーが切れて戻った */
  let tAct=Math.floor((now+J)/86400000)*86400000-J-2*3600000; tAct+=47318; if(tAct+2*3600000+20*60000>now) tAct-=86400000; const tA=tAct+120*60000;
  rt.boot=tA+380000; dv.xe.bootT=rt.boot;
  const L=[[tAct+400000,"%INSTALL-5-INSTALL_AUTO_ABORT_TIMER_PROGRESS: Switch 1 R0/0: rollback_timer: Install auto abort timer will expire in 6800 seconds"],
    [tA,"%INSTALL-5-INSTALL_AUTO_ABORT: Switch 1 R0/0: rollback_timer: Install auto abort timer expired: initiating abort"],[tA+2800,"%INSTALL-5-INSTALL_START_INFO: Switch 1 R0/0: install_engine: Started install abort"]];
  rt.logbuf=L.map(function(x){ return devStamp(dv,x[0])+": "+x[1]; }).concat(rt.logbuf||[]); }

const XE_TPL=[
{id:"odai224",name:"お題 224 IOS XE のバージョンアップ（Catalyst 9300・9200L）",tag:"お題",
 desc:"本社 3 階のアクセススイッチ（Catalyst 9300 のスタック ACC-SW1、9300 の ACC-SW2、9200L の ACC-SW3）を IOS XE 17.06.04 から 17.12.01 にあげます。事前の確認（版・モード・フラッシュの空き・BOOT 変数）、TFTP-SRV からイメージのコピーと MD5 の確認、install add file … activate commit、事後の確認と片づけ（install remove inactive）まで。ACC-SW2 は BUNDLE モードなので、INSTALL モードに切りかえながらあげます。手順書（切り戻しつき）も書きます。",saved:true,
 build:function(B){ xeBase224(B); },
 notes:odaiNote(-380,40,["お題 224 IOS XE のバージョンアップ","17.06.04 → 17.12.01","","① 事前確認：show version・show switch","   show install summary・show boot","   dir flash:（空きは足りる？）","② copy tftp://10.224.100.10/… flash:","   verify /md5（Cisco の値と同じ？）","③ install add file flash:… activate commit","④ 事後確認：版・INSTALL・PC から ping","⑤ install remove inactive で片づけ","   ACC-SW2 は BUNDLE → 先に boot を直す"])}];
const XE_TS=[
["1","イメージのコピーが Timed out で止まる","週末のバージョンアップに向けて、ACC-SW1 に 17.12.01 のイメージを入れておこうとしたら、copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash: が Timed out で止まる。ACC-SW1 から TFTP-SRV への ping は通る。作業記録：先週、セキュリティの監査を受けて、CORE-SW のサーバー VLAN（VLAN 100）の手前にフィルターを入れた（サーバーへの管理の通信だけ通す）。",
 function(B){ xeBase224(B,{acl:true}); },["copy が Timed out","","ACC-SW1：ping 10.224.100.10","copy tftp://… flash:（Timed out）","CORE-SW：show ip interface Vlan100","show access-lists（どれに当たる？）","→ TFTP は UDP 69 番"]],
["2","ACC-SW3（9200L）にイメージが入らない","ACC-SW3（Catalyst 9200L）に 17.12.01 のイメージ（cat9k_lite_iosxe.17.12.01.SPA.bin）を入れようとしたら、copy の途中で No space left on device と出て止まった。ACC-SW1・ACC-SW2 では同じ手順で入った。作業記録：このスイッチは 2 年前に 17.3 から 17.6 にあげたきり、フラッシュの片づけはしていない。",
 function(B){ xeBase224(B,{full:true}); },["9200L にイメージが入らない","","ACC-SW3：dir flash:","（何が、どれだけ場所をとっている？）","show install summary","→ 使っていないファイルを安全に消すには？"]],
["3","あげたはずの版が、朝には戻っていた","昨夜 22 時、ACC-SW1 を 17.12.01 にあげた。作業した山田さんは install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate を実行し、再起動のあと show version で 17.12.01 になったのを確かめて帰った。けさ、監視の担当から「ACC-SW1 が深夜に再起動して、版が 17.06.04 に戻っている」と連絡があった。",
 function(B){ xeBase224(B,{abort:true}); },["版が戻っていた","","ACC-SW1：show version（Last reload reason）","show install summary（I・U・C）","show logging | include INSTALL","→ activate のあと、何が足りなかった？"],function(N){ xeAbortLive(N); }],
["4","再起動したのに版があがらない","ACC-SW2（BUNDLE モード）を、前の担当者のやり方であげようとした。17.12.01 の .bin を flash: にコピーし（MD5 も確認ずみ）、boot system flash:cat9k_iosxe.17.12.01.SPA.bin を設定して write memory し、reload した。ところが show version は 17.06.04 のまま。",
 function(B){ xeBase224(B,{bundle2:true}); },["再起動しても版があがらない","","ACC-SW2：show version（System image file）","show boot（BOOT variable の順番）","show running-config | include boot","→ ROMMON はどの順で探す？"]],
["5","install add で「is corrupt」と出て止まる","ACC-SW1 で install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit を実行したら、is corrupt or is not a valid package と出て止まった。イメージは 3 時間前に TFTP-SRV から copy で入れた（エラーは出なかった）。Cisco のサイトに載っている MD5 は 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91。作業記録：TFTP-SRV のイメージは、ダウンロードが途中で一度切れたのを、そのまま使った。情報システム部が、正しいイメージを入れた USB メモリを ACC-SW1 の 1 号機に差してくれた。",
 function(B){ xeBase224(B,{bad:true}); },["install add で is corrupt","","ACC-SW1：dir flash:*.bin（大きさは？）","verify /md5 flash:… （Cisco の値と同じ？）","dir usbflash0:","→ 正しいイメージに入れかえる"]]];
XE_TS.forEach(function(x){ const no="225-"+x[0];
  XE_TPL.push({id:"ts225_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 224（バージョンアップ）の土台に、この申告の原因となる障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:x[5]||null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-380,40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,XE_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,XE_TPL);

/* サーバーの TFTP の一覧：イメージ（目印のファイル）は本当の大きさで見せる */
(function(){ const s0=svcPaneHtml; svcPaneHtml=function(dv){ let h=s0.apply(this,arguments); const T=(dv&&dv.cfg&&dv.cfg.tftpFiles)||{};
  Object.keys(T).forEach(function(f){ const M=xeMarkerOf(T[f]); if(!M) return; h=h.split('<b>'+esc(f)+'</b> <span>'+T[f].length+' bytes</span>').join('<b>'+esc(f)+'</b> <span>'+M.sz+' bytes（ラボ用のイメージ'+(M.bad?"・途中で切れている":"")+'）</span>'); });
  return h; }; })();
/* 自動ロールバックのタイマー：1 秒ごとに見る */
setInterval(function(){ try{ if(App.net&&App.net.data) xeTick(App.net,function(id){ return App.S&&App.S[id]||null; }); }catch(e){} },1000);
