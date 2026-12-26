/* =====================================================================
   V36 テンプレート — お題 227（Catalyst Center の SWIM で IOS XE を更新する）と障害対応 228-1〜5
     本社 4 階（10.227.0.0/16）：CORE-SW（9300）・ACC-SW1（9300 の 2 台のスタック）・ACC-SW2（9300）・ACC-SW3（9200L）。どれも INSTALL モード
     CATC1（Catalyst Center 10.227.100.20）が 4 台を Discovery 済み（Managed）。17.06.04 → 17.12.01
     新しい番号で作ったテンプレートなので、_renum:1・_renum2:1
   ===================================================================== */
var SWT_PW="Minato#Cc2026", SWT_SNMP=["dnac","Minato#Snmp1","Minato#Snmp2"];
var SWT_DL="C:\\Users\\admin\\Downloads\\";
function swtSnmp(){ return "snmp-server group DNAC v3 priv\nsnmp-server user "+SWT_SNMP[0]+" DNAC v3 auth sha "+SWT_SNMP[1]+" priv aes 128 "+SWT_SNMP[2]+"\n"; }
function swtAcc(host,ip,up,ports){ return xeMgmt(host)+XE_VL+ports.map(function(p){ return "interface "+p[0]+"\n description "+p[1]+"\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"; }).join("")+
  "interface "+up+"\n description CORE-SW\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n"+
  "interface Vlan99\n ip address "+ip+" 255.255.255.0\n no shutdown\nip default-gateway 10.227.99.1\n"+swtSnmp()+xeVty(); }
function swtCore(){ return xeMgmt("CORE-SW")+"ip routing\n"+XE_VL+
  [["TenGigabitEthernet1/1/1","ACC-SW1"],["TenGigabitEthernet1/1/2","ACC-SW2"],["GigabitEthernet1/0/3","ACC-SW3"]].map(function(p){ return "interface "+p[0]+"\n description "+p[1]+"\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n"; }).join("")+
  "interface GigabitEthernet1/0/8\n description CATC1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
  "interface Vlan10\n ip address 10.227.10.1 255.255.255.0\n no shutdown\ninterface Vlan99\n ip address 10.227.99.1 255.255.255.0\n no shutdown\ninterface Vlan100\n ip address 10.227.100.1 255.255.255.0\n no shutdown\n"+swtSnmp()+xeVty(); }
function swtPc(){ return [{path:SWT_DL+"cat9k_iosxe.17.12.01.SPA.bin",name:"cat9k_iosxe.17.12.01.SPA.bin",size:XE_SZ.std["17.12.01"].bin,md5:XE_MD5["cat9k_iosxe.17.12.01.SPA.bin"],mt:"2026-12-18 13:20"},
  {path:SWT_DL+"cat9k_lite_iosxe.17.12.01.SPA.bin",name:"cat9k_lite_iosxe.17.12.01.SPA.bin",size:XE_SZ.lite["17.12.01"].bin,md5:XE_MD5["cat9k_lite_iosxe.17.12.01.SPA.bin"],mt:"2026-12-18 13:26"}]; }
/* 土台：機器・Catalyst Center（Discovery 済み）・作業用のパソコンのイメージ */
function swtBase(B,o){ o=o||{}; const N=B.net;
  B.c9300("core","CORE-SW",560,60,1); B.c9300("acc1","ACC-SW1",240,300,2); B.c9300("acc2","ACC-SW2",580,320,1); B.c9200("acc3","ACC-SW3",900,320);
  B.sda("catc","cc","CATC1",930,60,"10.227.100.20","255.255.255.0","10.227.100.1");
  B.dev("pc","pc1","PC1",120,520); B.dev("pc","pc2","PC2",360,520); B.dev("pc","pc3","PC3",580,540); B.dev("pc","pc4","PC4",900,540);
  B.link("core","TenGigabitEthernet1/1/1","acc1","TenGigabitEthernet1/1/1"); B.link("core","TenGigabitEthernet1/1/2","acc2","TenGigabitEthernet1/1/1"); B.link("core","GigabitEthernet1/0/3","acc3","GigabitEthernet1/1/1");
  B.link("core","GigabitEthernet1/0/8","cc","Ethernet0");
  B.link("acc1","GigabitEthernet1/0/1","pc1","Ethernet0"); B.link("acc1","GigabitEthernet2/0/1","pc2","Ethernet0"); B.link("acc2","GigabitEthernet1/0/1","pc3","Ethernet0"); B.link("acc3","GigabitEthernet1/0/1","pc4","Ethernet0");
  [["pc1",11],["pc2",12],["pc3",13],["pc4",14]].forEach(function(p){ B.pc(p[0],"10.227.10."+p[1],"255.255.255.0","10.227.10.1"); });
  B.conf("core",swtCore());
  B.conf("acc1",swtAcc("ACC-SW1","10.227.99.11","TenGigabitEthernet1/1/1",[["GigabitEthernet1/0/1","PC1"],["GigabitEthernet2/0/1","PC2"]]));
  B.conf("acc2",swtAcc("ACC-SW2","10.227.99.12","TenGigabitEthernet1/1/1",[["GigabitEthernet1/0/1","PC3"]]));
  B.conf("acc3",swtAcc("ACC-SW3","10.227.99.13","GigabitEthernet1/1/1",[["GigabitEthernet1/0/1","PC4"]]));
  N.recompute(); N.recompute();
  ["core","acc1","acc2","acc3"].forEach(function(d){ N.dev(d).start=clone(N.dev(d).cfg); });
  const P=N.dev("cc").sda.cc; P.pw=SWT_PW;
  N.sdaSite("cc","Minato","HQ-4F"); N.sdaCreds("cc",{user:"netadmin",pw:XE_ADM,en:XE_EN,snmpUser:SWT_SNMP[0],snmpAuth:SWT_SNMP[1],snmpPriv:SWT_SNMP[2]});
  N.sdaDiscover("cc","10.227.99.1","10.227.99.13");
  const S=swOf(P); S.pc=swtPc(); N.recompute(); }
/* イメージ：o.std（9300 用を取り込み・Assign・golden）、o.lite（9200 用も）、o.liteRaw（9200 用は取り込んだだけ） */
function swtImgs(N,o){ const P=N.dev("cc").sda.cc, S=swOf(P), t=Date.now()-3600000;
  const put=function(file,fam,golden){ const I=xeImgOf(file); S.imgs.push({file:file,ver:I.ver,size:XE_SZ[I.fk][I.ver].bin,md5:XE_MD5[file],bad:false,fam:fam,golden:!!golden,st:"Imported",t0:t,src:SWT_DL+file}); };
  if(o.std) put("cat9k_iosxe.17.12.01.SPA.bin","9300",true);
  if(o.lite) put("cat9k_lite_iosxe.17.12.01.SPA.bin","9200",true);
  if(o.liteRaw) put("cat9k_lite_iosxe.17.12.01.SPA.bin",null,false);
  (P.inv||[]).forEach(function(e){ N.swReady("cc",e.d); }); }
var SWT_STEPS=["CATC1：Design › Image Repository","CATC1：Provision › Inventory（Focus：Software Images）","CATC1：Image Update Status（See Details）","ACC-SW1〜3：show version・show install summary・dir flash:"];
var SWT_TPL=[
{id:"odai3003",_renum:1,_renum2:1,name:"お題 227 Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update）",tag:"お題",
 desc:"本社 4 階のアクセススイッチ 3 台（ACC-SW1：9300 の 2 台のスタック、ACC-SW2：9300、ACC-SW3：9200L。3 台とも INSTALL モード）を、Catalyst Center（CATC1）の SWIM で 17.06.04 から 17.12.01 にあげます。1 台ずつ CLI でやったお題 223 と同じことを、画面から 3 台まとめて行います。"+
  "CATC1 のサインインは admin / "+SWT_PW+"。4 台は Discovery 済み（Managed）です。①Design › Image Repository の Import Image で、作業用のパソコンの cat9k_iosxe.17.12.01.SPA.bin と cat9k_lite_iosxe.17.12.01.SPA.bin を取り込み、MD5 を Cisco のページの値と比べる"+
  "（9300 用：8f7a1c0d5e2b9a64c3f18e7d0b5a2c91、9200 用：3c9e0a7b41d2f58e6a0b7c3d9e1f2a48） ②Imported Images の Assign で、それぞれ Catalyst 9300・9200 のシリーズに割り当て、☆ で golden にする ③Provision › Inventory を Focus：Software Images にして、3 台が Outdated で、準備の確認（Readiness）が ✔ かを見る"+
  " ④3 台にチェックを入れて Actions › Software Images › Image Update（Skip Activation はしない、Device Activation Order は Sequential）で Submit ⑤Image Update Status で 3 台とも Activation Success になり、3 台の show version が 17.12.01・INSTALL モードなら完成です（CORE-SW はこのお題ではあげません）。",
 build:function(B){ swtBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 227 Catalyst Center の SWIM","","サインイン：admin / "+SWT_PW,"① Design › Image Repository：Import Image（2 つ）","   MD5 を Cisco のページの値と比べる","② Imported Images：Assign（9300・9200）→ ☆（golden）","③ Provision › Inventory：Focus を Software Images に","   Outdated・Readiness の ✔ を見る","④ 3 台にチェック → Image Update（Sequential）","⑤ Image Update Status：Activation Success","","確かめ方："].concat(SWT_STEPS))}
];
/* 228 の形：std・lite を入れたあとの形に、1 か所だけ崩す */
var SWT_TS=[
["1","ACC-SW3 だけ Outdated にならない","作業の担当から：「Image Repository で 2 つのイメージ（9300 用と 9200 用）を取り込んで、17.12.01 を golden にした（☆）。Inventory の Software Images で、ACC-SW1・ACC-SW2 は Outdated になったが、ACC-SW3（9200L）だけ Outdated にならず、Image Update で選べない」。",
 function(B){ swtBase(B,{}); swtImgs(B.net,{std:true,liteRaw:true}); },null,["CATC1：Design › Image Repository（シリーズごとの表・Imported Images）","CATC1：Provision › Inventory（Software Images）の ACC-SW3"]],
["2","ACC-SW2 の準備の確認に ✖ が出る","作業の担当から：「イメージは golden にした。ACC-SW2 の Outdated を押すと、準備の確認（Readiness）に ✖ が 1 つあって、Image Update に進めない」。メモ：「ACC-SW2 は先月入れかえた機器。設定は前の機器の設定を流しこんだ（保存したかは覚えていない）」。",
 function(B){ swtBase(B,{}); swtImgs(B.net,{std:true,lite:true}); },function(N){ N.dev("acc2").start=null; N.swReady("cc","acc2"); },["CATC1：Inventory（Software Images）→ ACC-SW2 の Outdated（✖ の中身）","ACC-SW2：show startup-config","ACC-SW2：dir nvram:"]],
["3","ACC-SW1 の Flash check に ✖ が出る","作業の担当から：「ACC-SW1 の準備の確認で Flash check が ✖。でも ACC-SW1 で dir flash: を見ると 9 GB くらい空いている。なぜ足りないのか分からない」。メモ：「先週、TAC に頼まれてパケットキャプチャーを取った（2 号機のポートで）」。",
 function(B){ swtBase(B,{}); const X=xeOf(B.net.dev("acc1")); X.fl[2]["cap_gi2-0-1_1217.pcap"]={sz:9126805504,t:Date.now()-6*86400000,k:"file"}; swtImgs(B.net,{std:true,lite:true}); },null,["CATC1：Inventory（Software Images）→ ACC-SW1 の Outdated（Flash check の中身）","ACC-SW1：dir flash:・dir flash-2:","ACC-SW1：show switch"]],
["4","Image Update は Success なのに版が変わっていない","作業の担当から：「昨夜、3 台を選んで Image Update を実行し、Image Update Status は Success になった。けさ show version を見たら 3 台とも 17.06.04 のまま。PC からの苦情もなく、夜中に再起動した様子もない」。",
 function(B){ swtBase(B,{}); swtImgs(B.net,{std:true,lite:true}); },function(N){ swtSkipDone(N); },["CATC1：Image Update Status（Distribution・Activation の列、See Details）","ACC-SW1〜3：show version・dir flash:*.bin"]],
["5","ACC-SW1 の Activation が Failed になる","作業の担当から：「3 台で Image Update を実行した。ACC-SW2・ACC-SW3 は Activation Success になったが、ACC-SW1 だけ Activation Failed。もう一度やっても同じ」。メモ：「先月、別の担当者が ACC-SW1 で 17.12.01 を試そうとして、途中でやめた」。",
 function(B){ swtBase(B,{}); const N=B.net; N.xeSetup("acc1",{extra:[{ver:"17.12.01",k:"pkgs",t:Date.now()-30*86400000},{ver:"17.12.01",k:"bin",t:Date.now()-30*86400000-1800000}],st:{"17.06.04":"C","17.12.01":"I"}}); swtImgs(N,{std:true,lite:true}); },
 function(N){ swtAct5(N); },["CATC1：Image Update Status → ACC-SW1 の See Details（機器で実行したコマンドの出力）","ACC-SW1：show install summary・show install inactive"]]];
/* 228-4：Skip Activation のタスクが終わった形（.bin は 3 台に配ってある） */
function swtSkipDone(N){ const P=N.dev("cc").sda.cc, S=swOf(P), t=Date.now()-9*3600000, file9="cat9k_iosxe.17.12.01.SPA.bin", fileL="cat9k_lite_iosxe.17.12.01.SPA.bin";
  const T={id:++S.seq,name:"Image Update 4F アクセス 3 台",t0:t,t1:t+420000,skip:true,order:"sequential",abort:false,clean:false,st:"Success",devs:[]};
  ["acc1","acc2","acc3"].forEach(function(d,i){ const dv=N.dev(d), X=xeOf(dv), f=X.fk==="lite"?fileL:file9; xeUp(N,dv).forEach(function(n){ X.fl[n][f]={sz:XE_SZ[X.fk]["17.12.01"].bin,t:t+120000+i*60000,k:"bin"}; });
    T.devs.push({d:d,host:dv.cfg.host,from:"17.06.04",to:"17.12.01",file:f,dist:{st:"Distribution Success",t0:t,pct:100,t1:t+120000+i*60000},act:{st:"Skipped"},done:true,
      log:[swTime(t+120000+i*60000)+" Distribution Success："+f+" を "+xeUp(N,dv).map(function(n){ return xeFsLabel(N,dv,n); }).join("・")+" に置きました（MD5 "+XE_MD5[f]+" を確かめました）",swTime(t+120000+i*60000)+" Activation：Skipped（Skip Activation）"]}); });
  S.tasks.unshift(T); swHist(S,"タスク "+T.name+" が終わりました（Success）"); }
/* 228-5：ACC-SW2・ACC-SW3 は 17.12.01 になり、ACC-SW1 は install add で止まった形（出力は機器で実際に実行したもの） */
function swtAct5(N){ const P=N.dev("cc").sda.cc, S=swOf(P), t=Date.now()-3600000, file9="cat9k_iosxe.17.12.01.SPA.bin";
  const T={id:++S.seq,name:"Image Update 4F アクセス 3 台",t0:t,t1:t+900000,skip:false,order:"parallel",abort:false,clean:false,st:"Failed",devs:[]};
  const X1=xeOf(N.dev("acc1")); xeUp(N,N.dev("acc1")).forEach(function(n){ if(!X1.fl[n][file9]) X1.fl[n][file9]={sz:XE_SZ.std["17.12.01"].bin,t:t+120000,k:"bin"}; });
  const out=swCli(N,"acc1",["install add file flash:"+file9+" activate commit prompt-level none"]).filter(function(l){ return l.trim(); }), why=(out.filter(function(l){ return /FAILED/.test(l); })[0]||"").trim();
  T.devs.push({d:"acc1",host:"ACC-SW1",from:"17.06.04",to:"17.12.01",file:file9,dist:{st:"Distribution Success",t0:t,pct:100},act:{st:"Activation Failed",why:why},done:true,log:[swTime(t+120000)+" Distribution Success："+file9+" を flash:・flash-2: に置きました"].concat(out)});
  [["acc2",file9],["acc3","cat9k_lite_iosxe.17.12.01.SPA.bin"]].forEach(function(x){ N.xeSetup(x[0],{ver:"17.12.01"}); const dv=N.dev(x[0]); if(x[0]==="acc2"){ }
    T.devs.push({d:x[0],host:dv.cfg.host,from:"17.06.04",to:"17.12.01",file:x[1],dist:{st:"Distribution Success",t0:t,pct:100},act:{st:"Activation Success"},done:true,log:[swTime(t+600000)+" Activation Success：show version で 17.12.01（INSTALL モード）"]}); });
  (P.inv||[]).forEach(function(e){ const dv=N.dev(e.d); if(dv&&xeDev(dv)) e.ver=swRunVer(dv); });
  S.tasks.unshift(T); swHist(S,"タスク "+T.name+" が終わりました（Failed）"); N.recompute(); }
SWT_TS.forEach(function(x){ const no="228-"+x[0];
  SWT_TPL.push({id:"ts3004_"+x[0],_renum:1,_renum2:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 227（Catalyst Center の SWIM で IOS XE を更新する）の途中の形に、この申告の障害を入れてあります。CATC1 のサインインは admin / "+SWT_PW+"］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:x[4]||null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」","サインイン：admin / "+SWT_PW,""].concat(x[5]).concat(["","確かめ方："].concat(SWT_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,SWT_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,SWT_TPL);
