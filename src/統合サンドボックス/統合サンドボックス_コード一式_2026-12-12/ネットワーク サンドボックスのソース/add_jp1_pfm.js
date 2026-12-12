/* =====================================================================
   JP1（Phase 48）④ JP1/Performance Management：PFM - Manager・Web Console・Agent for Platform（UNIX・Windows）
   接続先マネージャー（jpcconf mgrhost）、サービスの起動停止（jpcspm）、サービス一覧（jpctool service list）、
   アラーム定義ファイル（jpctool alarm import/export/list/bind/unbind/active/inactive）、監視テンプレート、
   アラームの評価（しきい値・Damping）とアクション（JP1 イベント・コマンド）
   ===================================================================== */
var PFM_IV=5000;   /* 収集と評価の間隔（このラボでは 5 秒） */
var PFM_KEY={UNIX:{id:"U",name:"PFM - Agent for Platform (UNIX)",dm:"U8.0"},Windows:{id:"T",name:"PFM - Agent for Platform (Windows)",dm:"T5.0"}};
/* fields: record → field → [PFM-View name, value function] */
var PFM_FIELDS={U:{PI:{KERNELMODE_USERMODE_PERCENT:"CPU %",USERMODE_PERCENT:"User CPU %",KERNELMODE_PERCENT:"Kernel CPU %",IDLE_TIME_PERCENT:"Idle %",FREE_MEMORY_MBYTES:"Free Mem Mbytes",TOTAL_MEMORY_MBYTES:"Total Physical Mem Mbytes",ALLOCATED_MEMORY_PERCENT:"Alloc Mem %"},
    PD_FSL:{FILESYSTEM_NAME:"File System",TOTAL_MBYTES_FREE:"Mbytes Free",TOTAL_MBYTES_FREE_PERCENT:"Mbytes Free %",TOTAL_SIZE_IN_MBYTES:"Total Size Mbytes",TOTAL_MBYTES_IN_USE_PERCENT:"Mbytes in Use %"}},
  T:{PI:{PCT_TOTAL_PROCESSOR_TIME:"CPU %",AVAILABLE_BYTES:"Available Mbytes",TOTAL_PHYSICAL_MEMORY_KBYTES:"Total Physical Mem Mbytes",PCT_COMMITTED_BYTES_IN_USE:"% Committed Bytes in Use"}}};
var PFM_RECN={PI:"System Summary Overview (PI)",PD_FSL:"File System Detail - Local (PD_FSL)"};
/* monitoring templates (read-only alarm tables; only the alarms this lab evaluates) */
var PFM_TPL=[
  {name:"PFM UNIX Template Alarms [CPU] 09.00",key:"UNIX",prod:"U8.0",builtin:true,alarms:[{name:"User CPU",msg:"User mode CPU usage is %CVS%",on:true,conds:[{f:"PI_USERMODE_PERCENT",op:">",abn:85,warn:65}],damp:[2,3],acts:{}}]},
  {name:"PFM UNIX Template Alarms [DSK] 09.00",key:"UNIX",prod:"U8.0",builtin:true,alarms:[{name:"File System Free(L)",msg:"Disk Space(%CVS1) = %CVS2 MB",on:true,conds:[{f:"PD_FSL_FILESYSTEM_NAME",op:"<>",abn:"dummy",warn:"dummy"},{f:"PD_FSL_TOTAL_MBYTES_FREE",op:"<",abn:5120,warn:10240}],damp:null,acts:{}}]},
  {name:"PFM Windows Template Alarms [CPU] 09.00",key:"Windows",prod:"T5.0",builtin:true,alarms:[{name:"CPU Usage",msg:"CPU is at %CVS% utilization",on:true,conds:[{f:"PI_PCT_TOTAL_PROCESSOR_TIME",op:">=",abn:90,warn:80}],damp:[2,3],acts:{}}]}];
function pfmOf(dv){ if(!dv||!dv.lx||!jp1Has(dv,"pfmm")) return null; const L=lxOf(dv); return L.pfm||(L.pfm={run:true,web:true,agents:{},tables:{},binds:{},ast:{},hist:[],users:{ADMINISTRATOR:""}}); }
function pfmAgt(dv){ if(!dv||!jp1Has(dv,"pfma")) return null; const S=dv.lx?lxOf(dv):winOf(dv); return S.pfma||(S.pfma={run:true,mgr:null}); }
function pfmKeyOf(dv){ return dv.win?"Windows":"UNIX"; }
function pfmSid(dv,kind){ return PFM_KEY[pfmKeyOf(dv)].id+(kind||"A")+"1"+jbsName(dv); }
function pfmAgtUp(dv){ if(!dv||dv.off||!jp1Has(dv,"pfma")) return false; if(dv.win) return winSvcUp(dv,"JP1PCAGT_TA"); return !!pfmAgt(dv).run; }
function pfmTables(M,key){ const out=PFM_TPL.filter(function(t){ return !key||t.key===key; }); Object.keys(M.tables).forEach(function(n){ const t=M.tables[n]; if(!key||t.key===key) out.push(t); }); return out; }
function pfmTable(M,key,name){ return pfmTables(M,key).filter(function(t){ return t.name===name; })[0]||null; }
/* ---------------- the records an agent collects ---------------- */
function pfmRecords(net,dv){ const R={PI:[],PD_FSL:[]}; if(dv.lx){ const m=perfAt(net,dv,Date.now(),true);
    R.PI.push({KERNELMODE_USERMODE_PERCENT:+(m.usr+m.sys).toFixed(1),USERMODE_PERCENT:+m.usr.toFixed(1),KERNELMODE_PERCENT:+m.sys.toFixed(1),IDLE_TIME_PERCENT:+m.idle.toFixed(1),FREE_MEMORY_MBYTES:Math.round(m.free/1024),TOTAL_MEMORY_MBYTES:Math.round(m.memKB/1024),ALLOCATED_MEMORY_PERCENT:+(m.used/m.memKB*100).toFixed(1)});
    (typeof opsFsState==="function"?opsFsState(net,dv):[]).forEach(function(r){ if(/^(tmpfs|devtmpfs)$/.test(r.type)||r.net) return; const mb=1048576; R.PD_FSL.push({FILESYSTEM_NAME:r.mp,TOTAL_MBYTES_FREE:Math.round(r.avail/mb),TOTAL_MBYTES_FREE_PERCENT:+(r.avail/(r.size||1)*100).toFixed(1),TOTAL_SIZE_IN_MBYTES:Math.round(r.size/mb),TOTAL_MBYTES_IN_USE_PERCENT:+(r.used/(r.size||1)*100).toFixed(1)}); }); }
  else { const W=winOf(dv), t=Date.now(), load=(W.cpuLoad&&W.cpuLoad.until>t)?W.cpuLoad.pct:0, cpu=Math.min(99.9,4+((h32(dv.id+"|"+Math.floor(t/10000))%300)/100)+load);
    R.PI.push({PCT_TOTAL_PROCESSOR_TIME:+cpu.toFixed(1),AVAILABLE_BYTES:5120-Math.round(load*10),TOTAL_PHYSICAL_MEMORY_KBYTES:8388608,PCT_COMMITTED_BYTES_IN_USE:31.5}); }
  return R; }
/* ---------------- alarm definition file ---------------- */
function pfmNum(v){ const n=parseFloat(v); return isNaN(n)?String(v):n; }
function pfmParse(text){ const out={alarms:[],err:null}; let cur=null, sec=null, sub=null; const L=String(text||"").split("\n"); let ver=null;
  for(let i=0;i<L.length;i++){ const l=L[i].replace(/\r$/,"").trim(); if(!l||l[0]==="#") continue;
    const m=/^([^=\[]+?)\s*=\s*(.*)$/.exec(l);
    if(/^\[\[\[.+\]\]\]$/.test(l)){ sub=l; continue; }
    if(/^\[\[.+\]\]$/.test(l)){ sec=l.slice(2,-2); sub=null; if(sec==="General"){ cur={name:null,msg:"",on:true,conds:[],damp:null,acts:{},defs:{},line:i+1}; out.alarms.push(cur); } continue; }
    if(l==="[Alarm Data]"){ continue; }
    if(!m){ if(sub&&cur){ cur.defs[sec]=cur.defs[sec]||{}; cur.defs[sec].text=(cur.defs[sec].text?cur.defs[sec].text+"\n":"")+l; continue; } out.err=(i+1)+" 行目：解釈できない行です（"+l.slice(0,40)+"）"; return out; }
    const k=m[1].trim(), v=m[2].trim().replace(/^"(.*)"$/,"$1");
    if(!cur){ if(k==="Alarm Definition File Version"){ ver=v; if(v!=="0002"&&v!=="0001"){ out.err=(i+1)+" 行目：Alarm Definition File Version は 0002 です"; return out; } continue; } if(k==="Alarm Definition File Code") continue; out.err=(i+1)+" 行目：[Alarm Data] の [[General]] より前に "+k+" は書けません"; return out; }
    if(sec==="General"){ if(k==="Product"){ if(!/^[UT]\d+\.\d+$/.test(v)){ out.err=(i+1)+" 行目：Product は「製品 ID とデータモデルのバージョン」（例 U8.0・T5.0）です"; return out; } cur.prod=v; cur.key=v[0]==="U"?"UNIX":"Windows"; }
      else if(k==="Alarm Table Name") cur.table=v; else if(k==="Alarm Name") cur.name=v; else if(k==="Message Text") cur.msg=v; continue; }
    if(sec==="Advanced Setting"){ if(k==="Active Alarm") cur.on=v!=="N"; if(k==="Damping") cur.dampOn=v==="Y"; if(k==="Damping Count"){ const d=/^(\d+)\/(\d+)$/.exec(v); if(!d||+d[1]>+d[2]){ out.err=(i+1)+" 行目：Damping Count は「回数/インターバル」（例 2/3）です"; return out; } cur.dampV=[+d[1],+d[2]]; } if(k==="Evaluate All Data") cur.all=v==="Y"; continue; }
    if(sec==="Alarm Condition Expressions"&&k==="Condition"){ const c=/^([A-Z0-9_]+)\s*(>=|<=|<>|>|<|=)\s*([^,]+),(.+)$/.exec(v); if(!c){ out.err=(i+1)+" 行目：Condition は「フィールド 条件 異常値,警告値」です（例 PI_USERMODE_PERCENT>85,65）"; return out; }
      const rec=/^PD_FSL_/.test(c[1])?"PD_FSL":/^PI_/.test(c[1])?"PI":null, fld=rec?c[1].slice(rec.length+1):null, pid=cur.prod?cur.prod[0]:"U";
      if(!rec||!PFM_FIELDS[pid]||!PFM_FIELDS[pid][rec]||!PFM_FIELDS[pid][rec][fld]){ out.err=(i+1)+" 行目：フィールド "+c[1]+" はこのラボの "+(pid==="U"?"UNIX":"Windows")+" のレコードにありません（"+Object.keys(PFM_FIELDS[pid]||{}).map(function(r){ return Object.keys(PFM_FIELDS[pid][r]).map(function(f){ return r+"_"+f; }).join("・"); }).join("・")+"）"; return out; }
      cur.conds.push({f:c[1],op:c[2],abn:pfmNum(c[3]),warn:pfmNum(c[4])}); continue; }
    if(sec==="Actions"){ if(k==="JP1 Event") cur.acts.jp1=v==="Y"; else if(k==="Command") cur.acts.cmd=v==="None"||v===""?[]:v.split(",").map(function(x){ return x.trim(); }); else if(k==="E-mail") cur.acts.mail=v; else if(k==="SNMP") cur.acts.snmp=v; continue; }
    if(/^Action Definition/.test(sec)){ cur.defs[sec]=cur.defs[sec]||{}; cur.defs[sec][k]=v; continue; } }
  for(const a of out.alarms){ if(!a.prod||!a.table||!a.name){ out.err=a.line+" 行目からのアラームに Product・Alarm Table Name・Alarm Name がそろっていません"; return out; } if(!a.conds.length){ out.err="アラーム "+a.name+" に Condition がありません"; return out; }
    a.damp=a.dampOn&&a.dampV?a.dampV:null; const J=a.defs["Action Definition JP1 Event"]; if(a.acts.jp1){ if(!J||!J["Event ID"]||jp1Hex(J["Event ID"])==null||parseInt(J["Event ID"],16)>0x1fff&&parseInt(J["Event ID"],16)<0x7fff8000){ out.err="アラーム "+a.name+"：JP1 Event=Y のときは [[Action Definition JP1 Event]] に Event ID（0〜1fff）を書きます"; return out; } a.jp1={id:jp1Hex(J["Event ID"]),ah:J["Action Handler"]||"LOCAL",msg:J.Message||"%MTS",sw:J["Switch Alarm Level"]!=="N"}; }
    const C=a.defs["Action Definition Command"]; if(a.acts.cmd&&a.acts.cmd.length){ if(!C||!C["Command Name"]){ out.err="アラーム "+a.name+"：Command を使うときは [[Action Definition Command]] に Command Name を書きます"; return out; } a.cmd={name:C["Command Name"],ah:C["Action Handler"]||"LOCAL",on:a.acts.cmd}; } }
  if(!out.alarms.length) out.err="アラームの定義がありません"; return out; }
function pfmExport(T){ const L=["Alarm Definition File Version=0002","Alarm Definition File Code=UTF-8","[Alarm Data]"]; T.alarms.forEach(function(a){ L.push("[[General]]","Product="+T.prod,"Alarm Table Name="+T.name,'Alarm Name="'+a.name+'"','Message Text="'+a.msg+'"',"Check Value Exist=N","[[Advanced Setting]]","Active Alarm="+(a.on?"Y":"N"),"Regular Alarm=N","Evaluate All Data=N","Notify State=Alarm","Monitoring Regularly=Y","Damping="+(a.damp?"Y":"N")+(a.damp?"\nDamping Count="+a.damp[0]+"/"+a.damp[1]:""),"[[Alarm Condition Expressions]]");
  a.conds.forEach(function(c){ L.push("Condition="+c.f+c.op+c.abn+","+c.warn); }); L.push("[[Actions]]","E-mail=None","Command="+(a.cmd?a.cmd.on.join(","):"None"),"SNMP=None","JP1 Event="+(a.jp1?"Y":"N"));
  if(a.cmd) L.push("[[Action Definition Command]]","Command Name="+a.cmd.name,"Action Handler="+a.cmd.ah); if(a.jp1) L.push("[[Action Definition JP1 Event]]","Event ID="+a.jp1.id.replace(/^0+(?=.)/,""),"Action Handler="+a.jp1.ah,"Message="+a.jp1.msg,"Switch Alarm Level="+(a.jp1.sw?"Y":"N")); }); return L.join("\n")+"\n"; }
/* ---------------- evaluation ---------------- */
function pfmCmp(op,v,t){ if(typeof t==="string"&&typeof v==="string") return op==="<>"?v!==t:op==="="?v===t:false; v=+v; t=+t; return op===">"?v>t:op===">="?v>=t:op==="<"?v<t:op==="<="?v<=t:op==="="?v===t:op==="<>"?v!==t:false; }
/* one alarm on one record instance → "A" | "W" | "N" */
function pfmLevel(a,row){ const val=function(c){ const fld=c.f.replace(/^(PI|PD_FSL)_/,""); return row[fld]; };
  const all=function(k){ return a.conds.every(function(c){ const v=val(c); return v!=null&&pfmCmp(c.op,v,c[k]); }); }; return all("abn")?"A":all("warn")?"W":"N"; }
function pfmTick(net){ const now=Date.now(); net.data.devs.forEach(function(dv){ if(dv.off) return;
  /* agents register with their manager (22285/tcp) */
  if(jp1Has(dv,"pfma")){ const G=pfmAgt(dv); if(!pfmAgtUp(dv)||!G.mgr) return; const R=net.r(dv.id), Q=R.pfm||(R.pfm={t:0}); if(now-Q.t<PFM_IV) return; Q.t=now;
    const c=net.jp1Conn(dv.id,G.mgr,JP1_PORT.pfmNs); if(!c.ok){ G.err=c.why; return; } const md=net.dev(c.end), M=pfmOf(md); if(!M||!M.run){ G.err="接続先が PFM - Manager ではないか、停止しています"; return; } G.err=null;
    const sid=pfmSid(dv), key=pfmKeyOf(dv); M.agents[sid]=Object.assign(M.agents[sid]||{reg:now},{sid:sid,host:jbsName(dv),key:key,last:now,dev:dv.id});
    const recs=pfmRecords(net,dv), RT=pfmRt(net,md.id); RT.last[sid]={t:now,recs:recs}; const H=RT.series[sid]||(RT.series[sid]=[]); H.push({t:now,pi:recs.PI[0]}); if(H.length>120) H.shift();
    pfmEval(net,md,M,dv,sid,key,recs); } }); }
function pfmRt(net,mid){ const r=net.r(mid); return r.pfmm||(r.pfmm={last:{},series:{},acts:[]}); }
function pfmEval(net,md,M,adv,sid,key,recs){ (M.binds[sid]||[]).forEach(function(tn){ const T=pfmTable(M,key,tn); if(!T) return;
  T.alarms.forEach(function(a){ if(!a.on) return; const rec=/^PD_FSL_/.test(a.conds[0].f)?"PD_FSL":"PI";
    (recs[rec]||[]).forEach(function(row){ const inst=rec==="PD_FSL"?row.FILESYSTEM_NAME:"", k=sid+"|"+tn+"|"+a.name+"|"+inst, S=M.ast[k]||(M.ast[k]={st:"N",hits:[]});
      let lv=pfmLevel(a,row); S.hits.push(lv); const n=a.damp?a.damp[1]:1; if(S.hits.length>n) S.hits.shift();
      if(a.damp&&lv!=="N"){ const c=S.hits.filter(function(x){ return lv==="A"?x==="A":x!=="N"; }).length; if(c<a.damp[0]) lv=S.st==="N"?"N":(lv==="A"&&S.st==="W"?"W":S.st); }
      if(lv===S.st){ S.val=row; return; } const old=S.st; S.st=lv; S.t=Date.now(); S.val=row;
      const v1=a.conds.map(function(c){ return row[c.f.replace(/^(PI|PD_FSL)_/,"")]; }), msg=a.msg.replace(/%CVS(\d)/g,function(m,d){ return String(v1[+d-1]); }).replace(/%CVS/g,String(v1[v1.length-1]));
      const H={t:Date.now(),sid:sid,host:jbsName(adv),table:tn,alarm:a.name,inst:inst,st:lv,old:old,msg:msg}; M.hist.unshift(H); if(M.hist.length>300) M.hist.length=300;
      pfmActions(net,md,adv,a,H); }); }); }); if(net.onChange) net.onChange(md.id); }
var PFM_STN={A:"Abnormal",W:"Warning",N:"Normal"}, PFM_STJ={A:"異常",W:"警告",N:"正常"};
function pfmActions(net,md,adv,a,H){ const RT=pfmRt(net,md.id); const hostOf=function(ah){ if(ah==="LOCAL") return adv; const m=/^PH1(.+)$/.exec(ah||""); const h=m?m[1]:ah; return net.data.devs.filter(function(x){ return jp1Any(x)&&jbsSame(jbsName(x),h); })[0]||null; };
  const sub=function(s){ return String(s||"").replace(/%MTS/g,H.msg).replace(/%HNS/g,H.host).replace(/%AIS/g,H.alarm).replace(/%ATS/g,H.table).replace(/%SCS/g,PFM_STN[H.st]).replace(/%ANS/g,H.sid).replace(/%PTS/g,PFM_KEY[adv.win?"Windows":"UNIX"].name); };
  if(a.jp1){ const td=hostOf(a.jp1.ah), r={t:Date.now(),kind:"JP1 イベント",alarm:a.name,host:td?jbsName(td):a.jp1.ah,st:H.st};
    if(!td||!jp1Has(td,"base")||!jbsEvtUp(td)){ r.res="発行できません（アクションハンドラーのホストの JP1/Base が停止またはありません）"; }
    else { net.jbsEvIn(td.id,{id:a.jp1.id,sev:a.jp1.sw?(H.st==="A"?"Error":H.st==="W"?"Warning":"Information"):"Information",host:jbsName(adv),msg:sub(a.jp1.msg),src:"JP1/PFM",attrs:{PRODUCT_NAME:"/HITACHI/JP1/PFM/ALARM_EVENT",PFM_ALARM_NAME:a.name,PFM_ALARM_TABLE:H.table,PFM_ALARM_STATUS:PFM_STN[H.st],PFM_SERVICE_ID:H.sid,PFM_INSTANCE:H.inst}}); r.res="発行しました"; }
    RT.acts.unshift(r); }
  if(a.cmd&&a.cmd.on.indexOf(PFM_STN[H.st])>=0){ const td=hostOf(a.cmd.ah), r={t:Date.now(),kind:"コマンド",alarm:a.name,host:td?jbsName(td):a.cmd.ah,st:H.st,res:"実行中"}; RT.acts.unshift(r);
    if(!td||td.win){ r.res="実行できません（アクションハンドラー "+a.cmd.ah+"）"; } else jp1RunOn(net,td,"root",sub(a.cmd.name),function(x){ r.res=x.ok?"終了（戻り値 "+x.rc+"）":"実行できません："+x.why; r.out=x.out; if(net.onChange) net.onChange(md.id); }); }
  if(RT.acts.length>100) RT.acts.length=100; }
/* ---------------- services ---------------- */
function pfmMgrSvcs(dv){ const h=jbsName(dv); return [["PN1001","Name Server",22285],["PM1001","Master Manager",null],["PS1001","Master Store",null],["PE1001","Correlator",null],["PC1"+h,"Trap Generator",null],["PH1"+h,"Action Handler",null],["PT1"+h,"Status Server",22350]]; }
function pfmStatusOf(net,M,a){ const dv=net.dev(a.dev); if(!dv||dv.off||!pfmAgtUp(dv)||Date.now()-a.last>PFM_IV*3) return "Inactive"; return "Active"; }
/* =============================== commands =============================== */
function pfmNeed(sh,io,nm,mgr){ if(mgr?jp1Has(sh.dv,"pfmm"):jp1Has(sh.dv,"pfmm")||jp1Has(sh.dv,"pfma")) return true; io.err("-bash: "+nm+": command not found"); if(!sh.silent) io.err("（JP1/PFM - "+(mgr?"Manager":"Manager か Agent")+" が入ったサーバーで使うコマンドです）"); return false; }
jpCmd("jpcspm /opt/jp1pc/tools/jpcspm",function(sh,a,io,nm){ if(!pfmNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const sub=a[0], ki=a.indexOf("-key"), key=ki>=0?a[ki+1]:null; if((sub!=="start"&&sub!=="stop")||!key){ io.err("使い方: jpcspm {start|stop} -key {all|Manager|UNIX|AH}"); return 1; }
  const on=sub==="start", M=pfmOf(sh.dv), G=pfmAgt(sh.dv), out=[];
  if(M&&(key==="all"||key==="Manager"||key==="AH")){ M.run=on; pfmMgrSvcs(sh.dv).forEach(function(s){ out.push(""+s[1]+"（"+s[0]+"）を"+(on?"起動":"停止")+"しました"); }); }
  if(G&&(key==="all"||key==="UNIX"||key==="agtu")){ G.run=on; out.push("Agent Store（"+pfmSid(sh.dv,"S")+"）を"+(on?"起動":"停止")+"しました","Agent Collector（"+pfmSid(sh.dv)+"）を"+(on?"起動":"停止")+"しました"); if(on&&!G.mgr) out.push("接続先の PFM - Manager が設定されていません（jpcconf mgrhost define）"); }
  if(!out.length){ io.err("-key "+key+" のサービスはこのホストにありません"); return 1; } io.out(out); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jpcconf /opt/jp1pc/tools/jpcconf",function(sh,a,io,nm){ if(!pfmNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const G=pfmAgt(sh.dv), M=pfmOf(sh.dv);
  if(a[0]==="mgrhost"&&a[1]==="display"){ io.out("接続先の PFM - Manager ホスト名 : "+(M?jbsName(sh.dv)+"（このホスト）":G&&G.mgr||"（未設定）")); return 0; }
  if(a[0]==="mgrhost"&&a[1]==="define"){ const hi=a.indexOf("-host"), h=hi>=0?a[hi+1]:null; if(!h){ io.err("使い方: jpcconf mgrhost define -host <PFM - Manager のホスト名>"); return 1; } if(!G){ io.err("PFM - Agent が入っていません"); return 1; }
    if(G.run){ io.err("PFM のサービスが起動しているため、接続先を変更できません（jpcspm stop -key all で止めてから）"); return 1; }
    const go=function(){ G.mgr=h.toLowerCase(); io.out("接続先の PFM - Manager を "+h+" に設定しました"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; };
    if(a.indexOf("-y")>=0) return go(); return new Promise(function(res){ sh.ask("接続先の PFM - Manager を変更します。よろしいですか？(Y/N)",function(x){ if(!/^y/i.test(String(x||""))){ io.out("中止しました"); res(1); return; } res(go()); }); }); }
  io.err("このラボで使えるのは jpcconf mgrhost define -host <ホスト名> と jpcconf mgrhost display です"); return 1; });
function pfmToolArgs(a){ const o={_:[]}; for(let i=0;i<a.length;i++){ const x=a[i]; if(/^-(key|table|alarm|id|f|host|name)$/.test(x)){ o[x.slice(1)]=a[++i]; continue; } if(/^-/.test(x)){ o[x.slice(1)]=true; continue; } o._.push(x); } return o; }
jpCmd("jpctool /opt/jp1pc/tools/jpctool",function(sh,a,io,nm){ if(!pfmNeed(sh,io,nm,true)) return 127; const M=pfmOf(sh.dv), net=sh.net, o=pfmToolArgs(a.slice(2)), cat=a[0], sub=a[1];
  if(!M.run){ io.err("PFM - Manager のサービスが起動していません（jpcspm start -key all）"); return 1; }
  if(cat==="service"&&sub==="list"){ const re=new RegExp("^"+String(o.id||"*").replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$","i"); const rows=[];
    pfmMgrSvcs(sh.dv).forEach(function(s){ rows.push([jbsName(sh.dv),s[0],s[1],String(lxPid(sh.id,s[0])),s[2]?String(s[2]):"",M.run?"Active":"Inactive"]); });
    Object.keys(M.agents).sort().forEach(function(sid){ const A=M.agents[sid], st=pfmStatusOf(net,M,A), d=net.dev(A.dev); rows.push([A.host,sid,"Agent Collector",st==="Active"&&d?String(lxPid(d.id,sid)):"","",st]); rows.push([A.host,sid.replace(/^(.)A/,"$1S"),"Agent Store",st==="Active"&&d?String(lxPid(d.id,sid+"s")):"","",st]); });
    const sel=rows.filter(function(r){ return re.test(r[1])&&(!o.host||jbsSame(r[0],o.host)); }); io.out("Host Name  ServiceID         Service Name      PID    Port   Status"); io.out("---------  ----------------  ----------------  -----  -----  --------"); sel.forEach(function(r){ io.out(padR(r[0],10)+" "+padR(r[1],17)+" "+padR(r[2],17)+" "+padR(r[3],6)+" "+padR(r[4],6)+" "+r[5]); }); return 0; }
  if(cat!=="alarm"){ io.err("使い方: jpctool service list -id \"*\" ／ jpctool alarm {import|export|list|bind|unbind|active|inactive|check} ..."); return 1; }
  if(sub==="import"||sub==="check"){ if(!o.f){ io.err("使い方: jpctool alarm "+sub+" -f <アラーム定義ファイル> [-y]"); return 1; } const t=lxRead(net,sh.dv,lxNorm(o.f,sh.cwd)); if(t==null){ io.err("ファイル "+o.f+" がありません"); return 1; }
    const P=pfmParse(t); if(P.err){ io.err("アラーム定義ファイルに誤りがあります："+P.err); return 1; } if(sub==="check"){ io.out("アラーム定義ファイルに誤りはありません（アラーム "+P.alarms.length+" 個）"); return 0; }
    const by={}; P.alarms.forEach(function(x){ (by[x.table]||(by[x.table]=[])).push(x); });
    for(const tn of Object.keys(by)){ if(PFM_TPL.some(function(t){ return t.name===tn; })){ io.err(""+tn+" は監視テンプレートの名前なので使えません"); return 1; } }
    const go=function(){ Object.keys(by).forEach(function(tn){ const T=M.tables[tn]||(M.tables[tn]={name:tn,key:by[tn][0].key,prod:by[tn][0].prod,alarms:[]}); by[tn].forEach(function(x){ const i=T.alarms.findIndex(function(y){ return y.name===x.name; }); const A2={name:x.name,msg:x.msg,on:x.on,conds:x.conds,damp:x.damp,acts:x.acts,jp1:x.jp1||null,cmd:x.cmd||null}; if(i>=0) T.alarms[i]=A2; else T.alarms.push(A2); }); });
      Object.keys(M.ast).forEach(function(k){ if(Object.keys(by).some(function(tn){ return k.indexOf("|"+tn+"|")>0; })) delete M.ast[k]; });
      io.out("アラーム定義を取り込みました（アラームテーブル "+Object.keys(by).join("、")+"、アラーム "+P.alarms.length+" 個）"); if(net.onChange) net.onChange(sh.id); return 0; };
    if(o.y||Object.keys(by).every(function(tn){ return !M.tables[tn]; })) return go(); return new Promise(function(res){ sh.ask("同じ名前のアラームを上書きします。よろしいですか？(Y/N)",function(x){ if(!/^y/i.test(String(x||""))){ io.out("中止しました"); res(1); return; } res(go()); }); }); }
  if(sub==="list"){ const ts=pfmTables(M,o.key||null).filter(function(t){ return !o.table||t.name===o.table; }); if(!ts.length){ io.err("アラームテーブルがありません"); return 1; }
    ts.forEach(function(t){ io.out(t.name+"（"+t.key+(t.builtin?"・監視テンプレート":"")+"）"); t.alarms.forEach(function(x){ io.out("    "+padR(x.name,22)+" "+(x.on?"active  ":"inactive")+" "+x.conds.map(function(c){ return c.f+c.op+c.abn+","+c.warn; }).join(" AND ")+(x.jp1?"  JP1 イベント "+x.jp1.id:"")); });
      const b=Object.keys(M.binds).filter(function(s){ return M.binds[s].indexOf(t.name)>=0; }); io.out("    関連付け: "+(b.join(", ")||"なし")); }); return 0; }
  if(sub==="export"){ const T=pfmTable(M,o.key,o.table); if(!T||!o.f){ io.err("使い方: jpctool alarm export -key {UNIX|Windows} -table \"<アラームテーブル名>\" -f <出力ファイル>（テーブルがありません）"); return 1; } lxWrite(net,sh.dv,lxNorm(o.f,sh.cwd),pfmExport(T)); io.out("アラームテーブル "+T.name+" を "+o.f+" に出力しました"); return 0; }
  if(sub==="bind"||sub==="unbind"){ const T=pfmTable(M,o.key,o.table); if(!T){ io.err("-key "+(o.key||"")+" のアラームテーブル "+(o.table||"")+" がありません"); return 1; } if(!o.id){ io.err("使い方: jpctool alarm "+sub+" -key "+T.key+" -table \""+T.name+"\" -id <サービス ID> [-add]"); return 1; }
    const ids=Object.keys(M.agents).filter(function(s){ return new RegExp("^"+o.id.replace(/\*/g,".*")+"$").test(s); }); if(!ids.length){ io.err("サービス ID "+o.id+" のエージェントがありません（jpctool service list で確かめます）"); return 1; }
    for(const s of ids){ if(M.agents[s].key!==T.key){ io.err(""+s+" は "+M.agents[s].key+" のエージェントです（テーブルは "+T.key+"）"); return 1; } }
    ids.forEach(function(s){ const B=M.binds[s]||(M.binds[s]=[]); if(sub==="bind"){ if(!o.add) B.length=0; if(B.indexOf(T.name)<0) B.push(T.name); } else { const i=B.indexOf(T.name); if(i>=0) B.splice(i,1); } Object.keys(M.ast).forEach(function(k){ if(k.indexOf(s+"|")===0&&(sub==="unbind"||!o.add)&&(B.indexOf(k.split("|")[1])<0)) delete M.ast[k]; }); });
    io.out("アラームテーブル "+T.name+" を "+ids.join(", ")+" に"+(sub==="bind"?"関連付けました":"関連付けを解除しました")); if(net.onChange) net.onChange(sh.id); return 0; }
  if(sub==="active"||sub==="inactive"){ const T=pfmTable(M,o.key,o.table); if(!T||T.builtin){ io.err(""+(T?"監視テンプレートは変更できません（コピーして使います）":"アラームテーブルがありません")); return 1; } const al=T.alarms.filter(function(x){ return !o.alarm||x.name===o.alarm; }); if(!al.length){ io.err("アラーム "+o.alarm+" がありません"); return 1; }
    al.forEach(function(x){ x.on=sub==="active"; }); io.out("アラーム "+al.map(function(x){ return x.name; }).join("、")+" を"+(sub==="active"?"有効":"無効")+"にしました"); return 0; }
  io.err("jpctool alarm "+sub+" はこのラボでは使えません"); return 1; });
jpCmd("jpcwstart /opt/jp1pcwebcon/tools/jpcwstart",function(sh,a,io,nm){ if(!jp1Has(sh.dv,"pfmw")){ io.err("-bash: "+nm+": command not found"); return 127; } pfmOf(sh.dv).web=true; io.out("PFM - Web Console を起動しました"); return 0; });
jpCmd("jpcwstop /opt/jp1pcwebcon/tools/jpcwstop",function(sh,a,io,nm){ if(!jp1Has(sh.dv,"pfmw")){ io.err("-bash: "+nm+": command not found"); return 127; } pfmOf(sh.dv).web=false; io.out("PFM - Web Console を停止しました"); return 0; });
/* Windows agent */
jbsWinExe("jpcspm",function(c,a){ if(!jp1Has(c.dv,"pfma")) throw winNotFound("jpcspm"); const sub=a[0], ki=a.indexOf("-key"), key=ki>=0?a[ki+1]:null; if((sub!=="start"&&sub!=="stop")||!key) return jbsWinOut("使い方: jpcspm {start|stop} -key {all|Windows}"); const on=sub==="start", W=c.W;
  ["JP1PCAGT_TA","JP1PCAGT_TS"].forEach(function(k){ (W.svc[k]=W.svc[k]||{}).run=on; }); pfmAgt(c.dv).run=on; return jbsWinOut(["Agent Store（"+pfmSid(c.dv,"S")+"）を"+(on?"起動":"停止")+"しました","Agent Collector（"+pfmSid(c.dv)+"）を"+(on?"起動":"停止")+"しました"]); });
jbsWinExe("jpcconf",function(c,a){ if(!jp1Has(c.dv,"pfma")) throw winNotFound("jpcconf"); const G=pfmAgt(c.dv); if(a[0]==="mgrhost"&&a[1]==="display") return jbsWinOut("接続先の PFM - Manager ホスト名 : "+(G.mgr||"（未設定）"));
  if(a[0]==="mgrhost"&&a[1]==="define"){ const hi=a.indexOf("-host"), h=hi>=0?a[hi+1]:null; if(!h) return jbsWinOut("使い方: jpcconf mgrhost define -host <ホスト名>"); if(winSvcUp(c.dv,"JP1PCAGT_TA")) return jbsWinOut("PFM のサービスが起動しているため、接続先を変更できません（jpcspm stop -key all で止めてから）"); G.mgr=h.toLowerCase(); return jbsWinOut("接続先の PFM - Manager を "+h+" に設定しました"); }
  return jbsWinOut("このラボで使えるのは jpcconf mgrhost define -host <ホスト名> と jpcconf mgrhost display です"); });
/* the Windows CPU: a load you can put on to try the alarm (this lab only) */
winDef("Start-PfmLabCpuLoad",{p:["Percent","Seconds"],pos:["Percent","Seconds"],f:function(c,a){ const W=c.W; W.cpuLoad={pct:Math.min(95,+a.percent||90),until:Date.now()+(+a.seconds||60)*1000}; return [{__lines:["（このラボの機能）CPU に "+W.cpuLoad.pct+"% の負荷を "+(+a.seconds||60)+" 秒かけます"]}]; }});
/* ports, the Windows services follow the agent's run flag */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d);
  if(dv&&dv.lx&&!dv.off&&jp1Has(dv,"pfmm")&&(port===JP1_PORT.pfmNs||port===JP1_PORT.pfmVs||port===JP1_PORT.pfmWeb)){ const M=pfmOf(dv), up=port===JP1_PORT.pfmWeb?M.web:M.run; if(!up) return lxFwAllows(dv,"tcp",port)?"refused":"acl"; return lxFwAllows(dv,"tcp",port)?"ok":"acl"; }
  return l0.apply(this,arguments); }; })();
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ r0.apply(this,arguments); const dv=this.dev(d); if(!dv||dv.off||!dv.lx) return; if(jp1Has(dv,"pfmm")){ const M=pfmOf(dv); M.run=true; M.web=true; } if(jp1Has(dv,"pfma")) pfmAgt(dv).run=true; }; })();
JP1_TICKS.push(pfmTick);
