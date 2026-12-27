/* =====================================================================
   Sandbox V39 — ASA・FTD の TTL（12/27 のレビューで直した）
   実機の ASA は、通る IP パケットの TTL を既定では減らさない（traceroute にも ASA は出てこない）。
   policy-map の class で set connection decrement-ttl を入れたときだけ減らす（IPv6 の hop limit は減らさない）。
   FTD も既定では減らさない（FMC の Threat Defense Service Policy の Enable Decrement TTL は、このサンドボックスにはない）。
   前はほかの L3 機器と同じように 1 減らし、traceroute に ASA のアドレスが出ていた。
   使う場所（build.py のパッチ）：walkFrames の TTL・ping の応答の TTL・traceroute（IPv4 / IPv6）
   ===================================================================== */
function asaTtlKeep(net,d,pkt,v6){ const dv=net.dev(d); if(!dv||!dv.fw) return false; const k=typeof fwOf==="function"?fwOf(dv):null;
  if(k!=="asa"&&k!=="ftd") return false; if(k==="ftd"||v6) return true;
  try{ const P=asaP(dv.cfg), pols=[]; if(P.sp&&P.sp.global) pols.push(P.sp.global); Object.keys((P.sp&&P.sp.ifs)||{}).forEach(function(n){ pols.push(P.sp.ifs[n]); });
    for(let i=0;i<pols.length;i++){ const M=P.pm&&P.pm[pols[i]]; if(!M) continue;
      for(let j=0;j<M.cls.length;j++){ const cl=M.cls[j]; if(cl.set&&cl.set.decttl&&(cl.name==="class-default"||!pkt||(typeof asaClsMatch==="function"&&asaClsMatch(P,cl,pkt)))) return false; } } }catch(e){}
  return true; }
/* ping の応答の TTL：途中の機器のうち、TTL を減らす機器の数 */
function asaTtlHops(net,rv,v6){ const H=(rv&&rv.hops)||[]; let n=Math.max(0,H.length-2);
  for(let j=1;j<H.length-1;j++){ if(asaTtlKeep(net,H[j].d,H[j].pkt,v6)) n--; } return Math.max(0,n); }
/* 通信の流れのまとめ：ASA の行に「TTL はそのまま」を足す */
(function(){ const h0=Net.prototype.hopNotes; if(!h0) return; Net.prototype.hopNotes=function(w,i){ const out=h0.apply(this,arguments);
  try{ const H=w&&w.hops, h=H&&H[i]; if(Array.isArray(out)&&h&&i>0&&i<H.length-1&&!w.v6&&asaTtlKeep(this,h.d,h.pkt||w.pkt)){ const k=fwOf(this.dev(h.d));
      const t=k==="ftd"?"TTL は減らさない（FTD の既定）":"TTL は減らさない（ASA の既定。policy-map の class に set connection decrement-ttl を入れると 1 減らす）", ai=out.findIndex(function(x){ return /^ARP: /.test(x); }); if(ai>=0) out.splice(ai,0,t); else out.push(t); } }catch(e){}
  return out; }; })();
