/* =====================================================================
   Sandbox V39 — ASA・FTD の戻りの通信の出口（12/27 のレビューで直した）
   実機の ASA（と FTD の Lina）は、既存のセッションに一致する戻りの通信を、行きが入ってきたインターフェースから出す。
   そのインターフェースで次ホップを引き、経路がなければ捨てる（syslog 110003「Routing failed to locate next hop」、
   show asp drop の「No route to host (no-route)」）。前はルーティングテーブルのいちばん良い経路で、別のインターフェース
   （たとえばデフォルトルートの outside）に出していた。
   簡単にするため、いちばん良い経路の出口が行きの入口とちがえば捨てる（入口側にもっと短い経路があっても使わない）。
   マルチコンテキストとトランスペアレントモードは対象外（前のまま）
   ===================================================================== */
function asaRetOn(dv){ const k=typeof fwOf==="function"?fwOf(dv):null; return (k==="asa"||k==="ftd")&&!dv.cfg.mctx&&dv.cfg.fwmode!=="transparent"; }
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const r=fi.apply(this,arguments);
  try{ const dv=this.dev(d); if(r&&!r.drop&&ctx&&ctx.fwp&&ctx.fwp[d]&&ctx.fwp[d].rev&&!ctx.fwp[d].noState&&asaRetOn(dv)){ const s=fwSessFind(ctx,d,pkt); if(s&&s.ri) ctx.fwp[d].sess=s; } }catch(e){}
  return r; }; })();
(function(){ const fo=Net.prototype.fwOut; Net.prototype.fwOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d), st=ctx&&ctx.fwp&&ctx.fwp[d];
  if(st&&st.rev&&st.sess&&asaRetOn(dv)){ const c=dv.cfg, want=st.sess.ri, ro=fwName(c,outIf);
    if(want&&ro!==want){ delete ctx.fwp[d];
      const learn=!!(opt&&opt.learn), nif=fwName(c,inIf)||inIf, P=String(pkt.proto||"ip").toUpperCase(), icmp=pkt.proto==="icmp";
      const sp=icmp?0:(pkt.sport||0), dp=icmp?(pkt.dport||0):(pkt.dport||0);
      if(fwOf(dv)==="asa"&&typeof asaAsp==="function") asaAsp(this,d,"no-route",pkt,nif,learn);
      if(learn&&fwOf(dv)==="asa") this.log(d,"%ASA-6-110003: Routing failed to locate next hop for "+P+" from "+nif+":"+n2ip(pkt.src)+"/"+sp+" to "+want+":"+n2ip(pkt.dst)+"/"+dp);
      fwPt(opt&&opt.trace,"ROUTE-LOOKUP","DROP",[],["Routing failed to locate next hop for "+P+" from "+nif+":"+n2ip(pkt.src)+" to "+want+":"+n2ip(pkt.dst)]);
      return fwDrop("fw","戻りの通信（既存のセッション）は、行きが入ってきた "+want+" から出す。"+want+" 側に宛先 "+n2ip(pkt.dst)+" への経路がない（ルーティングテーブルでは "+(ro||outIf)+" に向いている）",opt&&opt.trace,{asp:"no-route"}); } }
  return fo.apply(this,arguments); }; })();
