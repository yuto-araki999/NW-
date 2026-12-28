/* =====================================================================
   V43 ENGINE — 運用で起きること（お題 279〜284）
   Zabbix（ZBX_TPL のホスト監視）の拡張：
     ・ホストグループ・ホストのマクロ（{$SNMP_COMMUNITY}・{$IF.UTIL.MAX}・{$IF.ERRORS.WARN}・{$CPU.UTIL.CRIT}・{$VFS.FS.PUSED.MAX.WARN／CRIT}）
     ・依存関係（上位のホスト）：上位のホストが ICMP で落ちているあいだ、下のホストのトリガーは変わらない
       （本物はトリガーごとに依存を設定する。この画面ではホスト単位でまとめて設定する）
     ・監視項目とトリガーの追加：CPU 使用率、インターフェースの送受信（bps）・エラー（毎秒）、FS [/] の使用率（Zabbix agent）
       判定はいまの値（本物は「5 分間の平均」などの式。シミュレーター）
     ・メンテナンス（データ収集あり）：期間中に出た障害は「メンテナンス中」として通知しない。期間が終わっても続いていれば通知する
     ・通知：メディアタイプ（Email：SMTP サーバー）・ユーザー（メールアドレス・通知する深刻度）・アクション（深刻度が○以上・ホストグループ）
       メールは ZBX から SMTP サーバーの 25 番に届くかで「送信済み／失敗」をアクションログに残す（届いたメールの中身は作らない）
     ・履歴とグラフ：いまの値（5 秒ごと）と、お題の筋書きで用意した過去の値（D.series）
     ・障害の更新：確認（コメント）と手動クローズ
   IOS：service sequence-numbers、show interfaces counters errors、
        速度とデュプレックスの不一致のエラー（端末の cfg.opsBg＝流れている通信の分だけ時間とともに増える）
   ===================================================================== */
var ZBX_MDEF={"{$SNMP_COMMUNITY}":"public","{$IF.UTIL.MAX}":"90","{$IF.ERRORS.WARN}":"2","{$CPU.UTIL.CRIT}":"90","{$VFS.FS.PUSED.MAX.WARN}":"80","{$VFS.FS.PUSED.MAX.CRIT}":"90"};
var ZBX_MLIST=["{$SNMP_COMMUNITY}","{$IF.UTIL.MAX}","{$IF.ERRORS.WARN}","{$CPU.UTIL.CRIT}","{$VFS.FS.PUSED.MAX.WARN}","{$VFS.FS.PUSED.MAX.CRIT}"];
function zbxX(D){ if(!D.media) D.media=null; if(!D.users) D.users=[]; if(!D.actions) D.actions=[]; if(!D.maint) D.maint=[]; if(!D.series) D.series={}; if(!D.seedProb) D.seedProb=[]; if(!D.seedLog) D.seedLog=[]; if(!D.aseq) D.aseq=1; if(!D.mseq) D.mseq=1; return D; }
function zbxMac(H,k){ const M=H.macros||{}; if(M[k]!=null&&String(M[k]).trim()!=="") return String(M[k]).trim(); if(k==="{$SNMP_COMMUNITY}") return H.comm||"public"; return ZBX_MDEF[k]; }
function zbxNum(H,k){ const v=parseFloat(zbxMac(H,k)); return isNaN(v)?parseFloat(ZBX_MDEF[k]):v; }
function zbxShortIf(n){ return String(n).replace(/^GigabitEthernet/,"Gi").replace(/^FastEthernet/,"Fa").replace(/^TenGigabitEthernet/,"Te").replace(/^Port-channel/,"Po"); }
function zbxBps(v){ v=+v||0; return v>=1e9?(v/1e9).toFixed(2)+" Gbps":v>=1e6?(v/1e6).toFixed(2)+" Mbps":v>=1e3?(v/1e3).toFixed(1)+" Kbps":Math.round(v)+" bps"; }
function zbxSevName(s){ return ZBX_SEV[s]||String(s); }
/* メンテナンス：いまその時刻にかかっているもの */
function zbxMaintOf(D,name,t){ return (D.maint||[]).filter(function(m){ return m.on!==false&&(m.hosts||[]).indexOf(name)>=0&&t>=m.from&&t<m.to; })[0]||null; }
/* 上位のホスト（依存）をたどる：どれかが ICMP で落ちていれば true */
function zbxParentDown(D,R,H){ const seen={}; let p=H.parent;
  while(p&&!seen[p]){ seen[p]=1; const P=D.hosts.find(function(x){ return x.name===p; }); if(!P) return false; const st=R.st[P.id]; if(P.on&&st&&st.trig&&st.trig.icmp) return true; p=P.parent; } return false; }
/* 履歴（いまの値）：5 秒ごと、2 時間ぶん */
function zbxHist(R,hid,k,v,t){ const H=R.hist||(R.hist={}), a=H[hid+"|"+k]||(H[hid+"|"+k]=[]); a.push([t,+v]); if(a.length>1440) a.splice(0,a.length-1440); }

/* ---------- 速度とデュプレックスの不一致：時間とともにエラーを増やす（流れている通信がある端末だけ） ---------- */
Net.prototype.opsAccrue=function(){ const now=Date.now(), self=this, last=this._opsAcT||now, dt=Math.min(600,Math.max(0,(now-last)/1000)); this._opsAcT=now;
  this.opsInit(); if(!dt) return;
  this.data.links.forEach(function(l){ const A=self.dev(l.a.d), B=self.dev(l.b.d); if(!A||!B) return; const h=isHost(A.type)&&A.cfg.opsBg?A:isHost(B.type)&&B.cfg.opsBg?B:null; if(!h) return;
    let g=null; try{ g=self.linkNeg(l); }catch(e){ return; } if(!g||g.a.dup===g.b.dup) return; if(!self.view) self.recompute(); const V=self.view;
    const sw=h===A?l.b:l.a, st=(V.ifs[sw.d]||{})[sw.i]; if(!st||st.st!=="up") return;
    const pps=+h.cfg.opsBg.pps||40, half=g.a.dup==="half"?l.a.d:l.b.d;
    [[l.a.d,l.a.i],[l.b.d,l.b.i]].forEach(function(z){ const dv=self.dev(z[0]); if(!dv||isHost(dv.type)) return; const Q=self.r(z[0]).qos||(self.r(z[0]).qos={}), I=Q.__if||(Q.__if={}), x=I[z[1]]||(I[z[1]]={});
      const k=(x._acc||0)+pps*dt*0.12; const n=Math.floor(k); x._acc=k-n; if(!n) return;
      if(z[0]===half){ x.late=(x.late||0)+Math.ceil(n/3); x.col=(x.col||0)+n; }
      else { x.crc=(x.crc||0)+n; x.runt=(x.runt||0)+Math.ceil(n/2); x.ierr=(x.ierr||0)+n+Math.ceil(n/2); }
      x.ip=(x.ip||0)+Math.round(pps*dt); x.ib=(x.ib||0)+Math.round(pps*dt*620); }); }); };
/* お題の筋書き：これまでのカウンター（機器の opsCnt）とログ（opsLog）を、開いたあと 1 回だけ入れる */
Net.prototype.opsInit=function(){ const self=this; this.data.devs.forEach(function(dv){ if(!dv.opsCnt&&!dv.opsLog) return; const rt=self.r(dv.id); if(rt.opsInitDone) return; rt.opsInitDone=true;
  if(dv.opsCnt){ const Q=rt.qos||(rt.qos={}), I=Q.__if||(Q.__if={}); Object.keys(dv.opsCnt).forEach(function(n){ const x=I[n]||(I[n]={}), y=dv.opsCnt[n]; Object.keys(y).forEach(function(k){ x[k]=(x[k]||0)+y[k]; }); }); }
  if(dv.opsLog){ rt.logbuf=dv.opsLog.concat(rt.logbuf||[]); rt.logCnt=(rt.logCnt||0)+dv.opsLog.length; rt.logSeqNo=Math.max(rt.logSeqNo||0,dv.opsLogSeq||0); } }); };
(function(){ const r0=Net.prototype.recompute; Net.prototype.recompute=function(){ const v=r0.apply(this,arguments); try{ this.opsInit(); }catch(e){} return v; }; })();
(function(){ if(typeof shInt!=="function") return; const s0=shInt; shInt=function(s){ try{ s.net.opsAccrue(); }catch(e){} return s0.apply(this,arguments); }; })();

/* ---------- show interfaces counters errors ---------- */
function opsIfShort(n){ return zbxShortIf(n); }
def("U P","show interfaces counters errors",function(s){ try{ s.net.opsAccrue(); }catch(e){}
  const Q=((s.net.r(s.id).qos||{}).__if)||{}, ns=Object.keys(s.c.ifs).filter(function(n){ return ifKind(n)==="phys"||ifKind(n)==="po"; }).sort(function(a,b){ return (ifKind(a)==="po")-(ifKind(b)==="po")||ifCmp(a,b); });
  const L=["","Port        Align-Err     FCS-Err    Xmit-Err     Rcv-Err  UnderSize  OutDiscards"];
  ns.forEach(function(n){ const I=Q[n]||{}; L.push(padR(opsIfShort(n),10)+padL(Math.floor((I.crc||0)/4),11)+padL(I.crc||0,12)+padL(0,12)+padL(I.ierr||0,12)+padL(I.runt||0,11)+padL(I.od||0,13)); });
  L.push("","Port      Single-Col  Multi-Col   Late-Col  Excess-Col  Carri-Sen      Runts     Giants");
  ns.forEach(function(n){ const I=Q[n]||{}, c=I.col||0; L.push(padR(opsIfShort(n),9)+padL(Math.ceil(c*0.6),11)+padL(Math.floor(c*0.4),11)+padL(I.late||0,11)+padL(0,12)+padL(0,11)+padL(I.runt||0,11)+padL(0,11)); });
  L.push(""); return L; },{user:true,types:["switch","l3switch"]});
Object.assign(KWP,{"show interfaces counters":"Show interface counters","show interfaces counters errors":"Show interface error counters"});
Object.assign(KW,{counters:"Show interface counters",errors:"Show interface error counters"});

/* ---------- service sequence-numbers ---------- */
def("G","service sequence-numbers",function(s,a,neg){ s.c.seqNum=neg?false:true; changed(s); },{neg:true,types:["router","switch","l3switch"]});
Object.assign(KWP,{"service sequence-numbers":"Stamp logger messages with a sequence number"});
Object.assign(KW,{"sequence-numbers":"Stamp logger messages with a sequence number"});
(function(){ const r0=runningConfig; runningConfig=function(net,dv,c){ const L=r0.apply(this,arguments); if(c&&c.seqNum&&Array.isArray(L)){ const i=L.findIndex(function(x){ return /^(no )?service password-encryption/.test(x); }); if(i>=0) L.splice(i+1,0,"service sequence-numbers"); } return L; }; })();
/* 1 つのメッセージに 1 つの番号：コンソール・バッファ・syslog に同じ番号が付く（IOS の形：000045: *Dec 28 10:12:03.456: %…） */
(function(){ const l0=Net.prototype.log; Net.prototype.log=function(d,msg,delay){ const dv=this.dev(d); if(!dv||!dv.cfg||!dv.cfg.seqNum||isHost(dv.type)||fwOf(dv)) return l0.apply(this,arguments);
  const rt=this.r(d), n=(rt.logSeqNo=(rt.logSeqNo||0)+1), pre=String(n).padStart(6,"0")+": ";
  let synced=false; try{ synced=!!(dv.cfg.ntp&&this.view&&this.ntpState(d).sync); }catch(e){}
  const ds=devStamp; devStamp=function(x,t){ const s0=ds.apply(this,arguments); if(x!==dv) return s0; const bare=String(s0).replace(/^\*/,""); return synced?"*"+pre+bare:pre+"*"+bare; };
  try{ return l0.apply(this,arguments); } finally { devStamp=ds; } }; })();

/* ---------- Zabbix：1 回の取得（もとの zbxPoll を置きかえる） ---------- */
Net.prototype.zbxPoll=function(d,force){ const dv=this.dev(d); if(!dv||!dv.lx||!zbxOn(dv)) return false; const L=lxOf(dv), D=zbxX(zbxDb(L)), R=zbxRt(this,d), now=Date.now(), self=this;
  if(!force&&now-R.last<5000) return false; R.last=now; if(!this.view) this.recompute(); try{ this.opsAccrue(); }catch(e){}
  const zip=lxIp(dv), newP=[], endP=[];
  /* 上位のホストを先に（依存の判定のため） */
  const depth=function(H){ let n=0, p=H.parent; const seen={}; while(p&&!seen[p]&&n<10){ seen[p]=1; n++; const P=D.hosts.find(function(x){ return x.name===p; }); p=P?P.parent:null; } return n; };
  D.hosts.slice().sort(function(a,b){ return depth(a)-depth(b); }).forEach(function(H){ const st=R.st[H.id]||(R.st[H.id]={items:{},avail:{},trig:{}}), ip=ip2n(H.ip), I=st.items, T={};
    if(!H.on){ st.avail={}; st.trig={}; R.prob.forEach(function(p){ if(p.host===H.id&&!p.end){ p.end=now; endP.push(p); } }); return; }
    const set=function(k,name,v,unit,num){ I[k]={name:name,v:v,unit:unit||"",t:now}; if(num!=null) zbxHist(R,H.id,k,num,now); };
    if(H.tpl.indexOf("icmp")>=0){ let ok=false; try{ ok=ip!=null&&zip!=null&&self.ping(d,ip,null,false).ok; }catch(e){} const rtt=ok?(0.4+(h32(H.ip+String(Math.floor(now/30000)))%40)/10):0;
      set("icmpping","ICMP ping",ok?1:0,"",ok?1:0); set("icmppingloss","ICMP loss",ok?0:100,"%"); set("icmppingsec","ICMP response time",ok?rtt.toFixed(1)+"ms":"0ms");
      st.avail.icmp=ok; T.icmp={name:"Unavailable by ICMP ping",sev:4,on:!ok}; }
    if(H.iface==="snmp"){ let r=null; const comm=zbxMac(H,"{$SNMP_COMMUNITY}"); try{ r=ip!=null?self.lxSnmpQuery(d,ip,{ver:"2c",comm:comm}):{err:"host"}; }catch(e){ r={err:"x"}; } const ok=!!r&&!r.err;
      st.avail.snmp=ok; T.nosnmp={name:"No SNMP data collection",sev:2,on:!ok};
      if(ok){ const rows=r.rows.filter(function(x){ return lxInView(r.view,x.o); }), g=function(o){ const x=rows.find(function(y){ return lxOidCmp(y.o,o)===0; }); return x?x.v:null; };
        const up=g([1,3,6,1,2,1,1,3,0]); set("sysname","System name",g([1,3,6,1,2,1,1,5,0])); set("uptime","Uptime (network)",up!=null?lxTicks(up).replace(/\.\d+$/,""):null);
        if(up!=null) T.restart={name:"Host has been restarted (uptime < 10m)",sev:2,on:up<60000};
        const tdv=r.dev?self.dev(r.dev):null;
        if(tdv&&!isHost(tdv.type)&&!tdv.lx&&!fwOf(tdv)&&(H.tpl.indexOf("ios-snmp")>=0||H.tpl.indexOf("generic-snmp")>=0)){
          let cpu=2; try{ const cs=self.coppState(tdv.id); if(cs) cpu=cs.cpu; }catch(e){} if(tdv.cfg.opsCpu!=null) cpu=+tdv.cfg.opsCpu;
          set("cpu","CPU utilization",cpu+" %","",cpu); const cmax=zbxNum(H,"{$CPU.UTIL.CRIT}"); T.cpu={name:"High CPU utilization (over "+cmax+"% for 5m)",sev:2,on:cpu>cmax}; }
        if(H.tpl.some(function(t){ return ZBX_TPL[t]&&ZBX_TPL[t].ifs; })){ const ifs=rows.filter(function(x){ return lxOidPre([1,3,6,1,2,1,2,2,1,2],x.o); });
          const Qi=tdv?(((self.r(tdv.id).qos||{}).__if)||{}):{}, E=st.errPrev||(st.errPrev={});
          ifs.forEach(function(x){ const ix=x.o[x.o.length-1], adm=g([1,3,6,1,2,1,2,2,1,7,ix]), op=g([1,3,6,1,2,1,2,2,1,8,ix]), dsc=x.v, nm=g([1,3,6,1,2,1,31,1,1,1,1,ix])||dsc, al=g([1,3,6,1,2,1,31,1,1,1,18,ix])||""; if(/^(Null|Loopback|Lo\d|Nu\d|Vlan|Vl\d)/.test(dsc)) return;
            const tag="Interface "+nm+"("+al+")";
            set("if.oper["+nm+"]",tag+": Operational status",String(op||"").replace(/\(\d\)/,""));
            const U=H.up||(H.up={}); if(/^up/.test(op||"")) U[nm]=true;
            T["link:"+nm]={name:tag+": Link down",sev:3,on:!!U[nm]&&/^up/.test(adm||"")&&/^down/.test(op||"")};
            if(!tdv) return; const full=dsc, inb=qRateOf(self,"ifin|"+tdv.id+"|"+full,"i"), outb=qRateOf(self,"if|"+tdv.id+"|"+full,"o");
            let sp=0; try{ const lk=self.linkAt(tdv.id,full); if(lk&&/^up/.test(op||"")) sp=self.linkNeg(lk).mbps*1e6; }catch(e){}
            if(/^up/.test(op||"")||I["if.in["+nm+"]"]){ set("if.in["+nm+"]",tag+": Bits received",zbxBps(inb),"",inb); set("if.out["+nm+"]",tag+": Bits sent",zbxBps(outb),"",outb); if(sp) set("if.speed["+nm+"]",tag+": Speed",zbxBps(sp)); }
            const umax=zbxNum(H,"{$IF.UTIL.MAX}"), util=sp?Math.max(inb,outb)/sp*100:0; T["util:"+nm]={name:tag+": High bandwidth usage (>"+umax+"%)",sev:2,on:sp>0&&util>umax};
            const ie=(Qi[full]||{}).ierr||0, pv=E[nm], ER=st.errRate||(st.errRate={}); let rate=ER[nm]||0;
            /* 毎秒のエラーは 4 秒以上あけた 2 回の値の差で出す（続けて取ったときは前の値のまま） */
            if(!pv||ie<pv.v){ E[nm]={v:ie,t:now}; if(pv) rate=0; } else if(now-pv.t>=4000){ rate=Math.max(0,(ie-pv.v)/((now-pv.t)/1000)); E[nm]={v:ie,t:now}; } ER[nm]=rate;
            if(ie||I["if.err["+nm+"]"]) set("if.err["+nm+"]",tag+": Inbound packets with errors",rate.toFixed(2)+" /s","",rate);
            const ewarn=zbxNum(H,"{$IF.ERRORS.WARN}"); T["err:"+nm]={name:tag+": High error rate (>"+ewarn+" for 5m)",sev:2,on:rate>ewarn}; }); }
        else if(H.tpl.indexOf("linux-snmp")>=0){ set("sysdescr","System description",g([1,3,6,1,2,1,1,1,0])); } }
      else { if(I.sysname) I.sysname.stale=true; } }
    if(H.iface==="agent"){ let ok=false; try{ const f=ip!=null?self.flow(d,ip,10050,false):{ok:false}; ok=!!f.ok; }catch(e){}
      st.avail.agent=ok; T.agent={name:"Zabbix agent is not available (for 3m)",sev:3,on:!ok};
      if(ok){ const ep=self.view.eps.find(function(e){ return e.ip===ip&&e.up; }), td=ep?self.dev(ep.d):null; set("agent.ping","Zabbix agent ping","Up (1)");
        if(td){ const upS=Math.floor((now-(self.r(td.id).boot||now))/1000); set("system.uptime","System uptime",Math.floor(upS/86400)+"d "+p2(Math.floor(upS/3600)%24)+":"+p2(Math.floor(upS/60)%60)+":"+p2(upS%60)); set("system.hostname","System hostname",td.lx?lxOf(td).host:td.label);
          const cu=(1+(h32(td.id+String(Math.floor(now/20000)))%120)/10); set("system.cpu.util","CPU utilization",cu.toFixed(2)+" %","",cu); set("vm.memory.utilization","Memory utilization",(28+(h32(td.id+"m")%25)+(h32(String(Math.floor(now/60000)))%30)/10).toFixed(1)+" %");
          T.restart={name:"Linux: "+(td.lx?lxOf(td).host:td.label)+" has been restarted (uptime < 10m)",sev:2,on:upS<600};
          if(td.lx&&typeof opsFsState==="function"){ let rows=[]; try{ rows=opsFsState(self,td); }catch(e){}
            rows.filter(function(x){ return x.mp==="/"||x.mp==="/var"||x.mp==="/var/log"; }).forEach(function(x){ const gb=(x.size/1073741824).toFixed(1);
              set("vfs.fs.pused["+x.mp+"]","FS ["+x.mp+"]: Space: Used, in %",x.pct+" %","",x.pct); set("vfs.fs.total["+x.mp+"]","FS ["+x.mp+"]: Space: Total",gb+" GB");
              const w=zbxNum(H,"{$VFS.FS.PUSED.MAX.WARN}"), c=zbxNum(H,"{$VFS.FS.PUSED.MAX.CRIT}");
              T["fs:"+x.mp]={name:"FS ["+x.mp+"]: Space is low (used > "+w+"%, total "+gb+"GB)",sev:2,on:x.pct>w&&x.pct<=c};
              T["fscrit:"+x.mp]={name:"FS ["+x.mp+"]: Space is critically low (used > "+c+"%, total "+gb+"GB)",sev:3,on:x.pct>c}; }); } } }
      else set("agent.ping","Zabbix agent ping","Down (0)"); }
    /* ICMP 以外は、ICMP で落ちているあいだは状態を変えない。上位のホスト（依存）が落ちているあいだは、どのトリガーも変えない */
    const down=T.icmp&&T.icmp.on, pdown=zbxParentDown(D,R,H), mt=zbxMaintOf(D,H.name,now);
    Object.keys(T).forEach(function(k){ const t=T[k], prev=st.trig[k]; if(pdown) return; if(down&&k!=="icmp") return; const on=t.on;
      if(on&&!prev){ const p={id:R.seq++,host:H.id,hname:H.name,key:k,name:t.name,sev:t.sev,since:now,end:null,maint:mt?mt.name:null,grp:H.grp||null}; R.prob.push(p); newP.push(p); zbxLogLine(self,d,"trigger \""+t.name+"\" on host \""+H.name+"\" changed to PROBLEM"); }
      if(!on&&prev){ R.prob.forEach(function(p){ if(p.host===H.id&&p.key===k&&!p.end){ p.end=now; endP.push(p); } }); zbxLogLine(self,d,"trigger \""+t.name+"\" on host \""+H.name+"\" changed to OK"); }
      st.trig[k]=on; });
    Object.keys(st.trig).forEach(function(k){ const tk=k==="icmp"?"icmp":k==="agent"?"linux-agent":null; if(tk&&H.tpl.indexOf(tk)<0&&!(k==="agent"&&H.iface==="agent")&&st.trig[k]){ R.prob.forEach(function(p){ if(p.host===H.id&&p.key===k&&!p.end){ p.end=now; endP.push(p); } }); delete st.trig[k]; } }); });
  /* 通知：新しい障害（メンテナンス中は送らない）・メンテナンスが終わっても続いている障害・復旧 */
  newP.forEach(function(p){ if(!p.maint) self.zbxNotify(d,p,"problem"); });
  R.prob.forEach(function(p){ if(p.end||!p.maint||p.notified||p.mNote) return; const H=D.hosts.find(function(x){ return x.id===p.host; }); if(H&&!zbxMaintOf(D,H.name,now)){ p.mNote=true; self.zbxNotify(d,p,"problem"); } });
  endP.forEach(function(p){ if(p.notified) self.zbxNotify(d,p,"recovery"); });
  if(R.prob.length>200) R.prob=R.prob.filter(function(p){ return !p.end||now-p.end<6*3600000; }).slice(-200);
  return true; };
/* アクション → ユーザー → メディアタイプ（Email）。届いたかは SMTP サーバーの 25 番につながるかで決める */
Net.prototype.zbxNotify=function(d,p,kind){ const dv=this.dev(d), D=zbxX(zbxDb(lxOf(dv))), R=zbxRt(this,d), now=Date.now(), self=this, A=R.alog||(R.alog=[]);
  D.actions.forEach(function(ac){ if(ac.on===false) return; if(p.sev<(+ac.minSev||0)) return; if(ac.grp&&ac.grp!==p.grp) return; if(kind==="recovery"&&ac.recovery===false) return;
    if(kind==="problem") p.notified=true;
    (ac.users||[]).forEach(function(un){ const u=D.users.find(function(x){ return x.name===un; });
      const e={id:D.aseq++,t:now,action:ac.name,kind:kind,host:p.hname,pname:p.name,sev:p.sev,user:un,to:u&&u.email||"",status:"Sent",info:""};
      if(!u||u.on===false){ e.status="Failed"; e.info="（シミュレーター：ユーザー "+un+" がいないか、無効です）"; }
      else if(!u.email){ e.status="Failed"; e.info="（シミュレーター：ユーザーにメールアドレス（メディア）がありません）"; }
      else if(u.sev&&u.sev.indexOf(p.sev)<0){ return; }
      else if(!D.media||D.media.on===false){ e.status="Failed"; e.info="（シミュレーター：メディアタイプ Email が無効です）"; }
      else { const ip=ip2n(D.media.smtp||""); let f={ok:false}; try{ f=ip!=null?self.flow(d,ip,+D.media.port||25,false):{ok:false}; }catch(x){}
        if(!f.ok){ e.status="Failed"; e.info="（シミュレーター：SMTP サーバー "+(D.media.smtp||"")+" の "+(+D.media.port||25)+" 番につながりません）"; } }
      A.push(e); if(A.length>300) A.splice(0,A.length-300); }); }); };
/* 画面・テスト・テンプレートから使う操作 */
Net.prototype.zbxHost=function(d,name){ return zbxDb(lxOf(this.dev(d))).hosts.find(function(x){ return x.name===name; })||null; };
Net.prototype.zbxSetHost=function(d,name,patch){ const H=this.zbxHost(d,name); if(!H) return {err:"no host"}; Object.keys(patch).forEach(function(k){ if(k==="macros"){ H.macros=Object.assign({},H.macros||{},patch.macros); Object.keys(H.macros).forEach(function(m){ if(H.macros[m]===""||H.macros[m]==null) delete H.macros[m]; }); if(patch.macros["{$SNMP_COMMUNITY}"]!=null) H.comm=patch.macros["{$SNMP_COMMUNITY}"]||"public"; } else H[k]=patch[k]; }); return {ok:true}; };
Net.prototype.zbxAddMaint=function(d,m){ const D=zbxX(zbxDb(lxOf(this.dev(d)))); if(!m.name) return {err:"名前を入れてください"}; if(!(m.to>m.from)) return {err:"終了は開始より後にしてください"}; if(!(m.hosts||[]).length) return {err:"ホストを 1 台以上選んでください"};
  D.maint.push({id:D.mseq++,name:m.name,hosts:m.hosts.slice(),from:+m.from,to:+m.to,on:true,collect:true}); return {ok:true}; };
Net.prototype.zbxDelMaint=function(d,id){ const D=zbxX(zbxDb(lxOf(this.dev(d)))); D.maint=D.maint.filter(function(m){ return m.id!==id; }); };
Net.prototype.zbxAck=function(d,pid,msg,close){ const R=zbxRt(this,d), p=R.prob.find(function(x){ return x.id===pid; }); if(!p) return {err:"no problem"}; p.ack={t:Date.now(),msg:msg||""}; if(close&&!p.end){ p.end=Date.now(); p.closed=true; const st=R.st[p.host]; if(st&&st.trig) st.trig[p.key]=true; } return {ok:true}; };
/* 過去の障害・アクションログ（筋書き）といまのものを合わせる */
function zbxAllProb(D,R){ return (D.seedProb||[]).map(function(p){ return Object.assign({seed:true},p); }).concat(R.prob); }
function zbxAllLog(D,R){ return (D.seedLog||[]).concat(R.alog||[]).slice().sort(function(a,b){ return b.t-a.t; }); }
/* グラフに出す値：筋書きの過去の値（D.series[ホスト名|項目]）＋いまの値 */
function zbxSeries(D,R,H,k){ const S=(D.series||{})[H.name+"|"+k], live=S&&S.noLive?[]:((R.hist||{})[H.id+"|"+k])||[]; return (S&&S.pts?S.pts:[]).concat(live); }

/* ---------- show archive config differences（startup-config と running-config の差） ---------- */
function opsCtx(lines){ const B=[], skip=/^(Building configuration|Current configuration|! Last configuration change|! NVRAM config|end$|!|version )/; let cur=null;
  lines.forEach(function(l){ if(!l||!l.trim()||skip.test(l)) { if(/^!/.test(l)) cur=null; return; } if(/^\s/.test(l)){ if(cur) cur.ch.push(l.trim()); return; } cur={p:l,ch:[]}; B.push(cur); }); return B; }
function opsCfgDiff(a,b){ const A=opsCtx(a), Bb=opsCtx(b), out=[], ma={}; A.forEach(function(x){ ma[x.p]=x; }); const mb={}; Bb.forEach(function(x){ mb[x.p]=x; });
  Bb.forEach(function(x){ const y=ma[x.p]; if(!y){ out.push("+"+x.p); x.ch.forEach(function(c){ out.push(" +"+c); }); return; }
    const add=x.ch.filter(function(c){ return y.ch.indexOf(c)<0; }), del=y.ch.filter(function(c){ return x.ch.indexOf(c)<0; }); if(!add.length&&!del.length) return;
    out.push(x.p); del.forEach(function(c){ out.push(" -"+c); }); add.forEach(function(c){ out.push(" +"+c); }); });
  A.forEach(function(y){ if(!mb[y.p]){ out.push("-"+y.p); y.ch.forEach(function(c){ out.push(" -"+c); }); } }); return out; }
def("P","show archive config differences nvram:startup-config system:running-config",function(s){ const dv=s.dv;
  if(!dv.start) return ["%Error opening nvram:startup-config (No such file or directory)"];
  const a=runningConfig(s.net,dv,dv.start,false), b=runningConfig(s.net,dv,dv.cfg,false), d=opsCfgDiff(a,b);
  return ["!Contextual Config Diffs:"].concat(d.length?d:["!No changes were found"]); },{types:["router","switch","l3switch"]});
def("P","show archive config differences",function(s){ const dv=s.dv; if(!dv.start) return ["%Error opening nvram:startup-config (No such file or directory)"];
  const a=runningConfig(s.net,dv,dv.start,false), b=runningConfig(s.net,dv,dv.cfg,false), d=opsCfgDiff(a,b); return ["!Contextual Config Diffs:"].concat(d.length?d:["!No changes were found"]); },{types:["router","switch","l3switch"]});
Object.assign(KWP,{"show archive config":"Configuration information","show archive config differences":"Show the differences between two configurations"});
Object.assign(KW,{differences:"Show the differences between two configurations","nvram:startup-config":"Startup configuration","system:running-config":"Running configuration"});
/* clear counters はスイッチでも（ルーターと同じ動き） */
def("P","clear counters",function(s){ const rt=s.net.r(s.id); rt.qos={}; rt.tunCnt={}; s.net.log(s.id,"%CLEAR-5-COUNTERS: Clear counter on all interfaces by console",100); },{types:["switch","l3switch"]});
