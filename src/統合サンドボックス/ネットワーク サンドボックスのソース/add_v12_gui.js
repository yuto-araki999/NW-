/* =====================================================================
   Sandbox V12 — お題タブ：「（配置のみ）」＝未設定・配線済みの札と説明、「配線なしで開く」
   （配線から練習したい人向け。チェックはこの端末の localStorage に覚える。保存した構成には関係しない）
   ===================================================================== */
(function(){
  const KEY="sbx-odai-nowire";
  function noWireOn(){ try{ return localStorage.getItem(KEY)==="1"; }catch(e){ return false; } }
  function noWireSet(v){ try{ localStorage.setItem(KEY,v?"1":"0"); }catch(e){} }
  function isOdaiBare(T){ return !!T&&/^odai\d/.test(T.id)&&/（配置のみ）/.test(T.name); }
  try{ const st=document.createElement("style"); st.textContent=".tplc .odw{font-size:10.5px;font-weight:700;border-radius:99px;padding:1px 8px;background:var(--ok-soft);color:var(--ok);white-space:nowrap}#odaiWire label{display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer}"; document.head.appendChild(st); }catch(e){}
  const r0=renderCfgDlg; renderCfgDlg=function(){ r0.apply(this,arguments); const L=$("tplList"); if(!L) return;
    let bar=$("odaiWire"); const on=(App.tplCat||"all")==="odai";
    if(on&&!bar){ bar=document.createElement("div"); bar.id="odaiWire"; bar.className="tsrand";
      bar.innerHTML='<span>「（配置のみ）」のお題は、機器と配線だけがそろった状態（未設定・配線済み）で開きます。設定は何も入っていません。</span>'+
        '<label><input type="checkbox" id="odaiNoWire"> 配線なしで開く（機器だけを置き、お題集の配線表を見て自分でつなぐ）</label>';
      L.parentNode.insertBefore(bar,L);
      bar.querySelector("#odaiNoWire").addEventListener("change",function(e){ noWireSet(e.target.checked); }); }
    if(bar){ bar.hidden=!on; const c=bar.querySelector("#odaiNoWire"); if(c) c.checked=noWireOn(); }
    L.querySelectorAll("[data-tpl]").forEach(function(b){ const T=TEMPLATES.find(function(t){ return t.id===b.dataset.tpl; });
      if(!isOdaiBare(T)||b.querySelector(".odw")) return; const s=document.createElement("span"); s.className="odw"; s.textContent="未設定・配線済み"; const top=b.querySelector(".top"); if(top) top.appendChild(s); }); };
  const o0=openTemplate; openTemplate=function(tid){ const T=TEMPLATES.find(function(t){ return t.id===tid; });
    if(isOdaiBare(T)&&noWireOn()){ const d=buildTemplate(T); d.links=[]; loadData(d,{id:null,name:T.name.replace("（配置のみ）","（配線なし）")});
      toast("配線なしで開きました。お題集の配線表どおりにつなぎます"); return; }
    return o0.apply(this,arguments); };
})();
